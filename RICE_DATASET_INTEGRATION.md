# RICE Dataset Integration Guide

## Overview

The RICE Dataset has been successfully integrated into the CloudClear AI backend. The dataset contains **500 paired satellite images**:
- **Cloud folder**: Cloudy satellite images (RGB PNG files, labeled 0-499)
- **Label folder**: Corresponding ground truth masks or labels (PNG files)

This integration allows you to:
1. Browse and explore the RICE dataset through the API
2. Process individual samples through the cloud removal pipeline
3. Batch process multiple samples in parallel
4. Download both original and processed images

## Dataset Configuration

The dataset path is configured in the `.env` file:

```env
RICE_DATASET_PATH=C:\Users\bolla\Downloads\RICE_DATASET\RICE1
```

You can modify this path if you have the dataset in a different location.

## New API Endpoints

### Dataset Information

#### Get Dataset Info
```
GET /api/rice/info
```
Returns metadata about the RICE dataset (sample count, paths, format).

**Example:**
```bash
curl http://localhost:8000/api/rice/info
```

**Response:**
```json
{
  "available": true,
  "total_samples": 500,
  "dataset_root": "C:\\Users\\bolla\\Downloads\\RICE_DATASET\\RICE1",
  "cloud_directory": "C:\\Users\\bolla\\Downloads\\RICE_DATASET\\RICE1\\cloud",
  "label_directory": "C:\\Users\\bolla\\Downloads\\RICE_DATASET\\RICE1\\label",
  "sample_format": "PNG (RGB)",
  "dataset_name": "RICE (forestation/rice fields dataset)"
}
```

#### List Samples
```
GET /api/rice/samples?limit=10
```
Get metadata for all samples or first N samples.

**Query Parameters:**
- `limit` (optional): Maximum number of samples to return. If omitted, returns all 500.

**Example:**
```bash
curl "http://localhost:8000/api/rice/samples?limit=5"
```

**Response:**
```json
{
  "total": 500,
  "returned": 5,
  "samples": [
    {
      "index": 0,
      "cloud_path": "C:\\...\\cloud\\0.png",
      "label_path": "C:\\...\\label\\0.png",
      "filename": "0.png"
    },
    ...
  ]
}
```

#### Get Sample Info
```
GET /api/rice/sample/{sample_id}/info
```
Get metadata for a specific sample.

**Example:**
```bash
curl http://localhost:8000/api/rice/sample/42/info
```

### Processing

#### Process Single Sample
```
POST /api/rice/process/{sample_id}
```
Start cloud removal processing on one RICE dataset sample. Returns immediately with a job ID for polling.

**Example:**
```bash
curl -X POST http://localhost:8000/api/rice/process/0
```

**Response:**
```json
{
  "job_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "sample_id": 0,
  "status": "queued",
  "message": "RICE dataset sample queued for processing",
  "filename": "0.png",
  "poll_url": "/api/status/{job_id}"
}
```

#### Batch Process Range
```
POST /api/rice/process-range?start=0&end=10
```
Start processing on a range of samples (runs in parallel).

**Query Parameters:**
- `start`: Starting sample ID (default: 0)
- `end`: Ending sample ID (default: last sample)

**Example:**
```bash
curl -X POST "http://localhost:8000/api/rice/process-range?start=0&end=9"
```

**Response:**
```json
{
  "processed": 10,
  "range": "0-9",
  "jobs": [
    {"sample_id": 0, "job_id": "...", "filename": "0.png"},
    {"sample_id": 1, "job_id": "...", "filename": "1.png"},
    ...
  ]
}
```

### Download

#### Download Cloud Image
```
GET /api/rice/sample/{sample_id}/cloud
```
Download the original cloudy satellite image from the dataset.

**Example:**
```bash
curl http://localhost:8000/api/rice/sample/0/cloud > sample_0.png
```

#### Download Label Image
```
GET /api/rice/sample/{sample_id}/label
```
Download the ground truth label/mask image.

**Example:**
```bash
curl http://localhost:8000/api/rice/sample/0/label > label_0.png
```

#### Check Job Status
```
GET /api/status/{job_id}
```
Check the processing status of a job (not specific to RICE, works for all jobs).

**Response:**
```json
{
  "job_id": "...",
  "status": "done",
  "progress": 1.0,
  "message": "Cloud removal complete!",
  "download_urls": {
    "cloud_free": "/api/download/{job_id}/cloud_free",
    "cloud_mask": "/api/download/{job_id}/cloud_mask",
    "confidence_map": "/api/download/{job_id}/confidence_map",
    "preprocessed": "/api/download/{job_id}/preprocessed"
  }
}
```

#### Download Processed Results
```
GET /api/download/{job_id}/{file_type}
```
Download the processed results. Replace `{file_type}` with one of:
- `cloud_free` - Cloud-removed image
- `cloud_mask` - Binary cloud detection mask
- `confidence_map` - Confidence heatmap
- `preprocessed` - Preprocessed input

**Example:**
```bash
curl http://localhost:8000/api/download/abc123/cloud_free > result.png
```

## Python Usage Examples

See `rice_dataset_examples.py` for complete Python examples.

### Quick Example: Process a Sample

```python
import requests
import json
from time import sleep

BASE_URL = "http://localhost:8000"

# 1. Start processing sample 0
response = requests.post(f"{BASE_URL}/api/rice/process/0")
job_id = response.json()["job_id"]
print(f"Processing started: {job_id}")

# 2. Poll for completion
while True:
    status_response = requests.get(f"{BASE_URL}/api/status/{job_id}")
    status = status_response.json()
    
    print(f"Progress: {status['progress']*100:.0f}% - {status['message']}")
    
    if status["status"] == "done":
        break
    elif status["status"] == "error":
        print(f"Error: {status['message']}")
        break
    
    sleep(2)

# 3. Download result
result = requests.get(f"{BASE_URL}/api/download/{job_id}/cloud_free")
with open("result.png", "wb") as f:
    f.write(result.content)
    
print("✅ Cloud removal complete! Saved to result.png")
```

### Batch Processing

```python
# Process samples 0-99 in parallel
response = requests.post(
    f"{BASE_URL}/api/rice/process-range",
    params={"start": 0, "end": 99}
)
jobs = response.json()["jobs"]
print(f"Started {len(jobs)} jobs for parallel processing")

# Get the job IDs for monitoring
job_ids = [job["job_id"] for job in jobs]

# Monitor all jobs
for job_id in job_ids:
    status_response = requests.get(f"{BASE_URL}/api/status/{job_id}")
    print(f"{job_id}: {status_response.json()['status']}")
```

## Integration Details

### New Files

1. **`dataset_loader.py`** - Core dataset handling module
   - `RICEDataset` class: Loads and manages the dataset
   - `initialize_rice_dataset()`: Factory function to load the dataset

2. **`rice_dataset_examples.py`** - Usage examples and testing utilities

### Modified Files

1. **`main.py`** - Backend API server
   - Added dataset initialization at startup
   - Added 8 new API endpoints for dataset access and processing
   - Added global `rice_dataset` variable

2. **`.env`** - Configuration file
   - Added `RICE_DATASET_PATH` configuration variable
   - Added `DATASET_FOLDER` configuration

## Starting the Backend

The dataset is automatically loaded when the backend starts:

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

You should see:
```
🌾 RICE Dataset initialized with 500 samples
```

If the dataset path is incorrect or the dataset is not found, you'll see:
```
⚠️  RICE Dataset not found at C:\Users\...
```

## Testing the Integration

### Using the Swagger UI

1. Start the backend server
2. Open http://localhost:8000/docs
3. Click on the "RICE Dataset" section to see all new endpoints
4. Try the endpoints interactively

### Using curl

```bash
# Get dataset info
curl http://localhost:8000/api/rice/info

# List first 10 samples
curl "http://localhost:8000/api/rice/samples?limit=10"

# Process sample 0
curl -X POST http://localhost:8000/api/rice/process/0

# Download result (replace job_id)
curl http://localhost:8000/api/download/{job_id}/cloud_free > result.png
```

### Using Python

```bash
python rice_dataset_examples.py
```

## Frontend Integration

To add RICE dataset UI to the frontend, you can create a new page that:

1. Calls `GET /api/rice/info` to show dataset information
2. Calls `GET /api/rice/samples?limit=20` to display sample thumbnails
3. Calls `POST /api/rice/process/{sample_id}` to start processing when user clicks a sample
4. Polls `GET /api/status/{job_id}` to show progress
5. Displays results from `GET /api/download/{job_id}/{file_type}`

Example component structure:

```
DatasetPage/
├── DatasetInfo.jsx         → Shows dataset statistics
├── SampleGrid.jsx          → Displays sample thumbnails (2x2 or 3x3 grid)
│   ├── SampleCard.jsx      → Individual sample with Process button
│   └── SampleModal.jsx     → Modal to view original and label
├── ProcessingQueue.jsx     → Shows active jobs
└── ResultsGallery.jsx      → Shows completed results
```

## Troubleshooting

### Dataset Not Found

If you see "RICE dataset not found":
1. Check that the dataset path in `.env` is correct
2. Verify the folder structure exists: `{RICE_DATASET_PATH}/cloud/` and `{RICE_DATASET_PATH}/label/`
3. Make sure you have read permissions on the dataset folder

### Job Returns Error

If a processing job fails:
1. Check the error message in the job status response
2. Ensure the image format is valid PNG/RGB
3. Check available disk space for output images
4. Review backend logs for more details

### Slow Performance with Batch Processing

If batch processing is slow:
1. The backend processes jobs sequentially in threads; parallel processing is I/O-bound
2. Try smaller batch sizes (e.g., 10-20 samples at a time instead of 100)
3. Monitor CPU/memory usage on your machine
4. Consider processing during off-peak hours for very large batches

## Next Steps

1. **Frontend Integration**: Create a new page to browse and process RICE dataset samples
2. **Evaluation Metrics**: Add API endpoints to compare processed images with ground truth labels
3. **Model Training**: Use the RICE dataset to fine-tune the cloud removal model
4. **Export Results**: Add endpoints to export all results in batch (ZIP file download)
5. **Dataset Analysis**: Add endpoints for dataset statistics, histogram analysis, etc.

## Support

For issues or questions:
1. Check the API documentation at `http://localhost:8000/docs`
2. Review examples in `rice_dataset_examples.py`
3. Check backend logs in the terminal where the server is running
