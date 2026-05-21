"""
main.py
-------
This is the entry point of the backend server.

It creates the FastAPI application and defines all the API routes
(endpoints) that the frontend calls.

API Routes:
    GET  /              → Welcome message
    GET  /health        → Check server is running
    POST /api/upload    → Upload satellite image, start processing
    GET  /api/status/{job_id}  → Check processing progress
    GET  /api/download/{job_id}/{file_type} → Download result files
    GET  /api/jobs      → List all jobs

Running the server:
    uvicorn main:app --reload --port 8000
"""

import os
import uuid
import json
import asyncio
import threading
from pathlib import Path
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

from models import JobStatus, HealthResponse
from dataset_loader import initialize_rice_dataset

# Load environment variables from .env file
load_dotenv()

# ─────────────────────────────────────────────
# APP SETUP
# ─────────────────────────────────────────────

app = FastAPI(
    title="CloudClear AI API",
    description="""
    AI-Based Satellite Cloud Removal System API.
    
    Upload a cloudy satellite image and receive:
    - Cloud-free reconstructed image
    - Cloud mask showing detected cloud regions
    - Confidence map showing AI certainty per pixel
    - Quality metrics (SSIM, PSNR, cloud coverage %)
    """,
    version="1.0.0",
    docs_url="/docs",      # Swagger UI available at http://localhost:8000/docs
    redoc_url="/redoc",    # ReDoc available at http://localhost:8000/redoc
)

# ─────────────────────────────────────────────
# CORS MIDDLEWARE
# ─────────────────────────────────────────────
# CORS = Cross-Origin Resource Sharing
# This allows our React frontend (running on port 5173)
# to make requests to this API (running on port 8000).
# Without this, browsers would block the requests for security.

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",    # Vite dev server
        "http://localhost:3000",    # Alternative React port
        "http://127.0.0.1:5173",
        "*",                        # Allow all origins in development
    ],
    allow_credentials=True,
    allow_methods=["*"],            # Allow GET, POST, PUT, DELETE, etc.
    allow_headers=["*"],            # Allow all headers
)

# ─────────────────────────────────────────────
# STORAGE SETUP
# ─────────────────────────────────────────────

UPLOAD_DIR = Path(os.getenv("UPLOAD_FOLDER", "uploads"))
OUTPUT_DIR = Path(os.getenv("OUTPUT_FOLDER", "outputs"))
DATASET_DIR = Path(os.getenv("DATASET_FOLDER", "dataset"))
JOB_STORE_FILE = Path(os.getenv("JOB_STORE_FILE", "job_store.json"))
UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)
DATASET_DIR.mkdir(exist_ok=True)

# In-memory job storage
# In production you would use a database (PostgreSQL/MongoDB)
# For development, a dictionary is simple and fast
jobs: dict = {}
job_store_lock = threading.Lock()

# RICE Dataset storage
# Loaded at startup from the RICE dataset path
rice_dataset = None

# ─────────────────────────────────────────────
# HELPER FUNCTIONS
# ─────────────────────────────────────────────

def save_jobs_to_disk():
    """Persist the jobs dictionary to disk."""
    with job_store_lock:
        try:
            with open(JOB_STORE_FILE, "w", encoding="utf-8") as f:
                json.dump(jobs, f, default=str, indent=2)
        except Exception as e:
            print(f"⚠️ Failed to save job store: {e}")


def load_jobs_from_disk():
    """Load persisted jobs from disk at startup."""
    if not JOB_STORE_FILE.exists():
        return
    try:
        with open(JOB_STORE_FILE, "r", encoding="utf-8") as f:
            stored = json.load(f)
            if isinstance(stored, dict):
                jobs.update(stored)
                print(f"✅ Loaded {len(jobs)} persisted jobs from {JOB_STORE_FILE}")
    except Exception as e:
        print(f"⚠️ Failed to load job store: {e}")


def create_job(job_id: str, filename: str) -> dict:
    """Create a new job entry in the jobs dictionary."""
    job = {
        "job_id": job_id,
        "filename": filename,
        "status": "queued",
        "progress": 0.0,
        "current_step": "Waiting to start",
        "message": "Job created and queued for processing",
        "created_at": datetime.now().isoformat(),
        "result": None,
        "error": None,
    }
    jobs[job_id] = job
    save_jobs_to_disk()
    return job


def update_job(job_id: str, status: str, progress: float, message: str, result=None):
    """Update a job's status. Called by the pipeline during processing."""
    if job_id in jobs:
        jobs[job_id]["status"] = status
        jobs[job_id]["progress"] = progress
        jobs[job_id]["current_step"] = message
        jobs[job_id]["message"] = message
        if result:
            jobs[job_id]["result"] = result
        save_jobs_to_disk()


def run_pipeline_thread(job_id: str, input_path: str, label_path: str = None):
    """
    Run the AI pipeline in a background thread.
    
    WHY A THREAD?
    Processing an image takes 10-30 seconds. If we ran this
    synchronously (blocking), the user would get no response
    until processing finished — the browser would think the
    server crashed.
    
    By running in a background thread, the API immediately
    returns a job_id, and the frontend polls /api/status
    every second to check progress.
    
    Args:
        job_id: Unique job identifier
        input_path: Path to input (cloud) image
        label_path: Optional path to ground truth label/mask (for RICE dataset)
    """
    try:
        from ai_pipeline import run_complete_pipeline
        
        def progress_callback(status, progress, message):
            update_job(job_id, status, progress, message)
        
        result = run_complete_pipeline(
            input_path=input_path,
            output_dir=str(OUTPUT_DIR),
            job_id=job_id,
            label_path=label_path,
            progress_callback=progress_callback
        )
        
        # Job finished successfully
        jobs[job_id]["status"] = "done"
        jobs[job_id]["progress"] = 1.0
        jobs[job_id]["message"] = "Cloud removal complete!"
        jobs[job_id]["result"] = result
        
    except Exception as e:
        # Job failed — record the error
        jobs[job_id]["status"] = "error"
        jobs[job_id]["message"] = f"Processing failed: {str(e)}"
        jobs[job_id]["error"] = str(e)
        save_jobs_to_disk()
        print(f"❌ Job {job_id} failed: {e}")


# ─────────────────────────────────────────────
# API ROUTES
# ─────────────────────────────────────────────

@app.get("/", tags=["General"])
def root():
    """Welcome endpoint — confirms the API is running."""
    return {
        "message": "🛰️ CloudClear AI API is running!",
        "docs": "http://localhost:8000/docs",
        "version": "1.0.0"
    }


@app.get("/health", response_model=HealthResponse, tags=["General"])
def health_check():
    """
    Health check endpoint.
    The frontend calls this to confirm the backend is alive.
    """
    return HealthResponse(
        status="ok",
        mode=os.getenv("AI_MODE", "demo"),
        version="1.0.0",
        message="CloudClear AI backend is running and ready."
    )


@app.post("/api/upload", tags=["Processing"])
async def upload_image(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """
    Upload a satellite image and start cloud removal processing.
    
    This endpoint:
    1. Validates the uploaded file
    2. Saves it to the uploads/ folder
    3. Creates a job entry
    4. Starts the AI pipeline in the background
    5. Immediately returns the job_id
    
    The client then polls GET /api/status/{job_id} for updates.
    
    Accepts: PNG, JPG, JPEG, TIFF, TIF files
    Max size: 50 MB (configurable in .env)
    """
    
    # Validate file type
    allowed_types = {
        "image/jpeg", "image/jpg", "image/png",
        "image/tiff", "image/x-tiff", "image/geotiff"
    }
    
    # Some browsers send different content types for the same format
    # We check both content_type and file extension
    file_ext = Path(file.filename).suffix.lower()
    allowed_extensions = {".jpg", ".jpeg", ".png", ".tif", ".tiff"}
    
    if file.content_type not in allowed_types and file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type '{file.content_type}'. Please upload PNG, JPG, or TIFF."
        )
    
    # Check file size (read content into memory first)
    content = await file.read()
    max_size_bytes = int(os.getenv("MAX_FILE_SIZE_MB", 50)) * 1024 * 1024
    
    if len(content) > max_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {os.getenv('MAX_FILE_SIZE_MB', 50)} MB."
        )
    
    # Generate unique job ID
    job_id = str(uuid.uuid4())
    
    # Save uploaded file
    input_filename = f"{job_id}{file_ext}"
    input_path = UPLOAD_DIR / input_filename
    
    with open(input_path, "wb") as f:
        f.write(content)
    
    print(f"✅ File uploaded: {file.filename} → {input_path}")
    
    # Create job entry
    job = create_job(job_id, file.filename)
    
    # Start AI processing in background thread
    thread = threading.Thread(
        target=run_pipeline_thread,
        args=(job_id, str(input_path)),
        daemon=True
    )
    thread.start()
    
    # Immediately return job_id — don't wait for processing to finish
    return {
        "job_id": job_id,
        "status": "queued",
        "message": "Image uploaded successfully. Processing started.",
        "filename": file.filename,
        "poll_url": f"/api/status/{job_id}"
    }


@app.post("/api/batch-process-dataset", tags=["Processing"])
def batch_process_dataset():
    """Start jobs for all files present in dataset directory."""
    valid_ext = {".jpg", ".jpeg", ".png", ".tif", ".tiff"}
    created_jobs = []

    for f in DATASET_DIR.glob("*"):
        if not f.is_file() or f.suffix.lower() not in valid_ext:
            continue

        job_id = str(uuid.uuid4())
        create_job(job_id, f.name)

        thread = threading.Thread(
            target=run_pipeline_thread,
            args=(job_id, str(f)),
            daemon=True
        )
        thread.start()

        created_jobs.append(job_id)

    return {
        "processed": len(created_jobs),
        "job_ids": created_jobs,
        "dataset_folder": str(DATASET_DIR)
    }


@app.get("/api/status/{job_id}", tags=["Processing"])
def get_job_status(job_id: str):
    """
    Get the current status of a processing job.
    
    The frontend calls this every 1-2 seconds to update
    the progress bar and status messages.
    
    Returns:
        - status: queued | preprocessing | cnn | unet | sar | gan | postprocess | confidence | done | error
        - progress: 0.0 to 1.0
        - message: Human readable status message
        - result: Filled when status = "done" (contains file URLs and metrics)
    """
    if job_id not in jobs:
        raise HTTPException(
            status_code=404,
            detail=f"Job '{job_id}' not found. It may have expired."
        )
    
    job = jobs[job_id].copy()
    
    # If done, add download URLs to the response
    if job["status"] == "done" and job.get("result"):
        result = job["result"]
        job["download_urls"] = {
            "cloud_free":     f"/api/download/{job_id}/cloud_free",
            "cloud_mask":     f"/api/download/{job_id}/cloud_mask",
            "confidence_map": f"/api/download/{job_id}/confidence_map",
            "preprocessed":   f"/api/download/{job_id}/preprocessed",
        }
    
    return job


@app.get("/api/download/{job_id}/{file_type}", tags=["Results"])
def download_result(job_id: str, file_type: str):
    """
    Download a processed output file.
    
    file_type options:
        cloud_free      → The cloud-removed satellite image
        cloud_mask      → Binary cloud detection mask
        confidence_map  → Per-pixel confidence heatmap
        preprocessed    → Preprocessed input image
    """
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = jobs[job_id]
    
    if job["status"] != "done":
        raise HTTPException(status_code=409, detail=f"Job is not complete yet. Status: {job['status']}")
    
    # Map file_type to actual file path
    result = job.get("result", {})
    file_map = {
        "cloud_free":     result.get("cloud_free_path"),
        "cloud_mask":     result.get("cloud_mask_path"),
        "confidence_map": result.get("confidence_map_path"),
        "preprocessed":   result.get("preprocessed_path"),
    }
    
    file_path = file_map.get(file_type)
    
    if not file_path:
        raise HTTPException(status_code=404, detail=f"File type '{file_type}' not found")
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail=f"File not found on disk: {file_path}")
    
    # Return the file as a downloadable response
    return FileResponse(
        path=file_path,
        filename=f"cloudclear_{file_type}_{job_id[:8]}.png",
        media_type="image/png"
    )


@app.get("/api/jobs", tags=["Admin"])
def list_all_jobs():
    """
    List all jobs and their current status.
    Useful for debugging and monitoring.
    """
    return {
        "total_jobs": len(jobs),
        "jobs": [
            {
                "job_id": jid,
                "status": j["status"],
                "progress": j["progress"],
                "created_at": j["created_at"],
                "filename": j.get("filename", "unknown")
            }
            for jid, j in jobs.items()
        ]
    }


@app.delete("/api/jobs/{job_id}", tags=["Admin"])
def delete_job(job_id: str):
    """Delete a job and its associated files."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = jobs[job_id]
    result = job.get("result", {})
    
    # Delete output files from disk
    for key in ["cloud_free_path", "cloud_mask_path", "confidence_map_path", "preprocessed_path"]:
        path = result.get(key)
        if path and os.path.exists(path):
            os.remove(path)
    
    del jobs[job_id]
    save_jobs_to_disk()
    
    return {"message": f"Job {job_id} deleted successfully"}


# ─────────────────────────────────────────────
# RICE DATASET API ENDPOINTS
# ─────────────────────────────────────────────

@app.get("/api/rice/info", tags=["RICE Dataset"])
def rice_dataset_info():
    """Get information about the RICE dataset."""
    if rice_dataset is None:
        raise HTTPException(
            status_code=503,
            detail="RICE dataset is not loaded. Check if the dataset path is configured correctly."
        )
    
    stats = rice_dataset.get_dataset_stats()
    return {
        "available": True,
        **stats
    }


@app.get("/api/rice/samples", tags=["RICE Dataset"])
def rice_list_samples(limit: Optional[int] = None):
    """
    Get list of all samples in the RICE dataset.
    
    Query Parameters:
        limit: Maximum number of samples to return (default: all)
    
    Returns:
        List of sample metadata with indices and filenames
    """
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    samples = rice_dataset.get_sample_list(limit=limit)
    return {
        "total": len(samples),
        "returned": len(samples),
        "samples": samples
    }


@app.get("/api/rice/sample/{sample_id}/info", tags=["RICE Dataset"])
def rice_sample_info(sample_id: int):
    """Get metadata about a specific sample."""
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    sample = rice_dataset.get_sample_info(sample_id)
    if not sample:
        raise HTTPException(status_code=404, detail=f"Sample {sample_id} not found")
    
    return sample


@app.post("/api/rice/process/{sample_id}", tags=["RICE Dataset"])
async def rice_process_sample(sample_id: int):
    """
    Start cloud removal processing on a specific RICE dataset sample.
    
    This works just like /api/upload but uses a pre-loaded dataset image
    instead of accepting a file upload. The label image is used as the
    ground truth to guide cloud removal.
    """
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    sample = rice_dataset.get_sample_info(sample_id)
    if not sample:
        raise HTTPException(status_code=404, detail=f"Sample {sample_id} not found")
    
    # Generate unique job ID
    job_id = str(uuid.uuid4())
    
    # Use both cloud image and label from the dataset
    input_path = sample["cloud_path"]
    label_path = sample["label_path"]
    
    print(f"✅ Starting RICE dataset processing: Sample {sample_id}")
    print(f"   Cloud image: {input_path}")
    print(f"   Label image: {label_path}")
    print(f"   Job ID: {job_id}")
    
    # Create job entry
    job = create_job(job_id, sample["filename"])
    
    # Start AI processing in background thread with both cloud and label images
    thread = threading.Thread(
        target=run_pipeline_thread,
        args=(job_id, input_path, label_path),
        daemon=True
    )
    thread.start()
    
    return {
        "job_id": job_id,
        "sample_id": sample_id,
        "status": "queued",
        "message": "RICE dataset sample queued for processing (using label as ground truth)",
        "filename": sample["filename"],
        "poll_url": f"/api/status/{job_id}"
    }


@app.post("/api/rice/process-range", tags=["RICE Dataset"])
async def rice_process_range(
    start: int = 0,
    end: Optional[int] = None,
):
    """
    Start batch processing on a range of RICE dataset samples.
    
    Query Parameters:
        start: Starting sample ID (default: 0)
        end: Ending sample ID (default: last sample)
    
    Returns:
        List of created job IDs
    """
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    total_samples = rice_dataset.get_sample_count()
    
    if end is None:
        end = total_samples - 1
    
    if start < 0 or start >= total_samples or end >= total_samples or start > end:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid range. Dataset has {total_samples} samples (0-{total_samples-1})"
        )
    
    created_jobs = []
    
    for sample_id in range(start, end + 1):
        sample = rice_dataset.get_sample_info(sample_id)
        if not sample:
            continue
        
        job_id = str(uuid.uuid4())
        create_job(job_id, sample["filename"])
        
        thread = threading.Thread(
            target=run_pipeline_thread,
            args=(job_id, sample["cloud_path"], sample["label_path"]),
            daemon=True
        )
        thread.start()
        
        created_jobs.append({
            "sample_id": sample_id,
            "job_id": job_id,
            "filename": sample["filename"]
        })
    
    return {
        "processed": len(created_jobs),
        "jobs": created_jobs,
        "range": f"{start}-{end}"
    }


@app.get("/api/rice/sample/{sample_id}/cloud", tags=["RICE Dataset"])
def rice_get_cloud_image(sample_id: int):
    """
    Download the cloudy (original) image for a RICE dataset sample.
    """
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    sample = rice_dataset.get_sample_info(sample_id)
    if not sample:
        raise HTTPException(status_code=404, detail=f"Sample {sample_id} not found")
    
    cloud_path = sample["cloud_path"]
    if not os.path.exists(cloud_path):
        raise HTTPException(status_code=404, detail="Cloud image not found on disk")
    
    return FileResponse(
        path=cloud_path,
        filename=f"rice_sample_{sample_id}_cloud.png",
        media_type="image/png"
    )


@app.get("/api/rice/sample/{sample_id}/label", tags=["RICE Dataset"])
def rice_get_label_image(sample_id: int):
    """
    Download the label/mask image for a RICE dataset sample.
    """
    if rice_dataset is None:
        raise HTTPException(status_code=503, detail="RICE dataset not loaded")
    
    sample = rice_dataset.get_sample_info(sample_id)
    if not sample:
        raise HTTPException(status_code=404, detail=f"Sample {sample_id} not found")
    
    label_path = sample["label_path"]
    if not os.path.exists(label_path):
        raise HTTPException(status_code=404, detail="Label image not found on disk")
    
    return FileResponse(
        path=label_path,
        filename=f"rice_sample_{sample_id}_label.png",
        media_type="image/png"
    )


# ─────────────────────────────────────────────
# STARTUP AND SHUTDOWN EVENTS
# ─────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    """Runs when the server starts. Good place for initialization."""
    global rice_dataset
    
    print("=" * 50)
    print("🛰️  CloudClear AI Backend Starting...")
    print(f"   Mode: {os.getenv('AI_MODE', 'demo')}")
    print(f"   Upload folder: {UPLOAD_DIR.absolute()}")
    print(f"   Output folder: {OUTPUT_DIR.absolute()}")
    print(f"   API docs: http://localhost:8000/docs")
    print(f"   Job store file: {JOB_STORE_FILE.absolute()}")
    print("=" * 50)
    
    load_jobs_from_disk()
    
    # Initialize RICE dataset
    rice_path = os.getenv("RICE_DATASET_PATH", "C:\\Users\\bolla\\Downloads\\RICE_DATASET\\RICE1")
    rice_dataset = initialize_rice_dataset(rice_path)
    
    if rice_dataset:
        print(f"🌾 RICE Dataset initialized with {rice_dataset.get_sample_count()} samples")
    else:
        print(f"⚠️  RICE Dataset not found at {rice_path}")


@app.on_event("shutdown")
async def shutdown_event():
    """Runs when the server shuts down."""
    print("👋 CloudClear AI Backend shutting down...")