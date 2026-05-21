"""
RICE Dataset Integration Examples
==================================

This file demonstrates how to use the RICE dataset integration
in the CloudClear AI backend.

Available API Endpoints:
  Dataset Information:
    GET  /api/rice/info                    → Get dataset info
    GET  /api/rice/samples?limit=10        → List samples
    GET  /api/rice/sample/{id}/info        → Get sample metadata

  Processing:
    POST /api/rice/process/{sample_id}     → Process single sample
    POST /api/rice/process-range           → Batch process samples
    
  Download:
    GET  /api/rice/sample/{id}/cloud       → Download cloud image
    GET  /api/rice/sample/{id}/label       → Download label/mask
    GET  /api/status/{job_id}              → Check processing status
    GET  /api/download/{job_id}/{file_type} → Download results

Examples (using curl or Python requests):
"""

import requests
import json
from time import sleep

# Configuration
BASE_URL = "http://localhost:8000"
HEADERS = {"Content-Type": "application/json"}


def get_dataset_info():
    """Get information about the RICE dataset."""
    response = requests.get(f"{BASE_URL}/api/rice/info")
    print("Dataset Info:")
    print(json.dumps(response.json(), indent=2))


def list_samples(limit=10):
    """List first N samples in the dataset."""
    response = requests.get(f"{BASE_URL}/api/rice/samples", params={"limit": limit})
    data = response.json()
    print(f"\nFirst {limit} samples:")
    for sample in data["samples"][:3]:  # Print first 3
        print(f"  Sample {sample['index']}: {sample['filename']}")
    print(f"  ... and {len(data['samples']) - 3} more samples")


def get_sample_info(sample_id):
    """Get metadata for a specific sample."""
    response = requests.get(f"{BASE_URL}/api/rice/sample/{sample_id}/info")
    print(f"\nSample {sample_id} Info:")
    print(json.dumps(response.json(), indent=2))


def process_single_sample(sample_id):
    """Start processing a single RICE dataset sample."""
    print(f"\nProcessing Sample {sample_id}...")
    response = requests.post(f"{BASE_URL}/api/rice/process/{sample_id}")
    data = response.json()
    job_id = data["job_id"]
    print(f"Job created: {job_id}")
    print(f"Poll status at: /api/status/{job_id}")
    return job_id


def check_job_status(job_id):
    """Check the status of a processing job."""
    response = requests.get(f"{BASE_URL}/api/status/{job_id}")
    data = response.json()
    
    print(f"\nJob Status ({job_id}):")
    print(f"  Status: {data['status']}")
    print(f"  Progress: {data['progress']*100:.1f}%")
    print(f"  Message: {data['message']}")
    
    return data["status"]


def process_sample_range(start, end):
    """Start batch processing on a range of samples."""
    print(f"\nBatch Processing Samples {start}-{end}...")
    response = requests.post(
        f"{BASE_URL}/api/rice/process-range",
        params={"start": start, "end": end}
    )
    data = response.json()
    print(f"Created {len(data['jobs'])} jobs")
    return [job["job_id"] for job in data["jobs"]]


def download_result(job_id, file_type="cloud_free"):
    """Download a processed result file."""
    response = requests.get(f"{BASE_URL}/api/download/{job_id}/{file_type}")
    filename = f"result_{job_id[:8]}_{file_type}.png"
    with open(filename, "wb") as f:
        f.write(response.content)
    print(f"Downloaded: {filename}")


def download_original_image(sample_id):
    """Download the original cloudy image from the dataset."""
    response = requests.get(f"{BASE_URL}/api/rice/sample/{sample_id}/cloud")
    filename = f"rice_sample_{sample_id}_cloud.png"
    with open(filename, "wb") as f:
        f.write(response.content)
    print(f"Downloaded: {filename}")


def download_label_image(sample_id):
    """Download the label/mask image from the dataset."""
    response = requests.get(f"{BASE_URL}/api/rice/sample/{sample_id}/label")
    filename = f"rice_sample_{sample_id}_label.png"
    with open(filename, "wb") as f:
        f.write(response.content)
    print(f"Downloaded: {filename}")


def process_and_wait(sample_id, poll_interval=2):
    """
    Process a sample and wait for it to complete.
    
    Args:
        sample_id: The RICE dataset sample ID
        poll_interval: Seconds between status checks
    """
    print(f"\n{'='*50}")
    print(f"Processing Sample {sample_id}...")
    print(f"{'='*50}")
    
    # Start processing
    response = requests.post(f"{BASE_URL}/api/rice/process/{sample_id}")
    job_id = response.json()["job_id"]
    print(f"Job ID: {job_id}")
    
    # Poll for completion
    while True:
        status = check_job_status(job_id)
        
        if status == "done":
            print(f"\n✅ Processing complete!")
            download_result(job_id, "cloud_free")
            break
        elif status == "error":
            print(f"\n❌ Processing failed!")
            break
        else:
            print(f"Waiting... (will check again in {poll_interval} seconds)")
            sleep(poll_interval)


if __name__ == "__main__":
    """
    Example workflow:
    1. Get dataset info
    2. List samples
    3. Process a single sample
    4. Batch process multiple samples
    """
    
    print("RICE Dataset Integration Examples")
    print("=" * 50)
    
    try:
        # 1. Get dataset information
        get_dataset_info()
        
        # 2. List available samples
        list_samples(limit=10)
        
        # 3. Get info about a specific sample
        get_sample_info(0)
        
        # 4. Download original and label for sample 0
        print("\nDownloading sample images...")
        download_original_image(0)
        download_label_image(0)
        
        # 5. Process a single sample and wait for completion
        process_and_wait(sample_id=0, poll_interval=2)
        
        # 6. Batch process samples 1-5
        print("\n" + "="*50)
        print("Batch Processing Samples 1-5...")
        job_ids = process_sample_range(start=1, end=5)
        print(f"Created {len(job_ids)} jobs for parallel processing")
        
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to backend at {BASE_URL}")
        print("Make sure the FastAPI server is running: uvicorn main:app --reload")
    except Exception as e:
        print(f"❌ Error: {e}")
