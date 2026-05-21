"""
models.py
---------
Data structure definitions for the CloudClear AI API.
These Pydantic models define what data comes IN and goes OUT of the API.
"""

from pydantic import BaseModel
from typing import Optional


# ─────────────────────────────────────────────
# RESPONSE MODELS — data that goes OUT of API
# ─────────────────────────────────────────────

class JobStatus(BaseModel):
    """
    Represents the current state of a processing job.
    The frontend polls this to show the progress bar.
    """
    job_id: str
    status: str
    progress: float
    current_step: str
    message: str
    created_at: str
    result: Optional[dict] = None


class HealthResponse(BaseModel):
    """
    Returned by the /health endpoint.
    Confirms the server is alive and shows current mode.
    """
    status: str
    mode: str
    version: str
    message: str


class ProcessingMetrics(BaseModel):
    """
    Quality metrics of the cloud removal result.
    """
    cloud_coverage_percent: float
    reconstruction_confidence: float
    ssim_score: float
    psnr_db: float
    processing_time_seconds: float


class ProcessingResult(BaseModel):
    """
    Complete result returned when a job finishes.
    """
    job_id: str
    cloud_free_image_url: str
    cloud_mask_url: str
    confidence_map_url: str
    metrics: ProcessingMetrics
    status: str = "done"


class ErrorResponse(BaseModel):
    """
    Standard error format so frontend always knows what to expect.
    """
    error: str
    detail: str
    job_id: Optional[str] = None