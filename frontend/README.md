# Satellite AI Frontend

Minimal frontend for CloudClear AI backend.

## Run

1. Start backend (from `backend/`):
   - `uvicorn main:app --reload --port 8000`

2. Serve frontend directory (from `frontend/`):
   - `python -m http.server 5173`
   - open http://localhost:5173

## How it works

- Upload image -> POST `/api/upload`
- Poll `/api/status/{job_id}` until `done`
- Show download URLs for:
  - `/api/download/{job_id}/cloud_free`
  - `/api/download/{job_id}/cloud_mask`
  - `/api/download/{job_id}/confidence_map`
  - `/api/download/{job_id}/preprocessed`

If backend runs on a different host/port, edit `API_BASE` in `app.js`.
