# 🚀 RICE Dataset Integration - Quick Start Guide

## What's Been Done

Your RICE dataset at `C:\Users\bolla\Downloads\RICE_DATASET\RICE1` has been fully integrated into the backend! 

**Summary of changes:**
- ✅ Created `dataset_loader.py` - manages access to the 500 satellite images
- ✅ Updated `main.py` - added 8 new API endpoints for the dataset
- ✅ Updated `.env` - configured the dataset path
- ✅ Updated `requirements.txt` - fixed Python compatibility
- ✅ Created full documentation with examples

## 🎯 Quick Test (5 minutes)

### Step 1: Start the Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

**Expected output:**
```
🌾 RICE Dataset initialized with 500 samples
✅ Application startup complete
```

### Step 2: Open API Documentation

Open in browser: **http://localhost:8000/docs**

You'll see all endpoints including a new "RICE Dataset" section.

### Step 3: Try an Endpoint

In the Swagger UI:
1. Find `GET /api/rice/info` under "RICE Dataset"
2. Click "Try it out"
3. Click "Execute"

You should see the dataset metadata with 500 samples listed.

## 📱 Common Operations

### Get Dataset Info
```bash
curl http://localhost:8000/api/rice/info
```

### List First 10 Samples
```bash
curl "http://localhost:8000/api/rice/samples?limit=10"
```

### Process a Single Sample
```bash
curl -X POST http://localhost:8000/api/rice/process/0
```
Returns:
```json
{
  "job_id": "12345...",
  "sample_id": 0,
  "status": "queued",
  "poll_url": "/api/status/12345..."
}
```

### Check Processing Status
```bash
curl http://localhost:8000/api/status/12345...
```

### Download Result (when done)
```bash
curl http://localhost:8000/api/download/12345.../cloud_free > result.png
```

### Batch Process Samples 0-9
```bash
curl -X POST "http://localhost:8000/api/rice/process-range?start=0&end=9"
```

## 🐍 Python Testing

Run the provided examples:

```bash
cd backend
python rice_dataset_examples.py
```

This will:
1. Show dataset info
2. List available samples
3. Download a sample image
4. Process it through the pipeline
5. Show the results

## 📖 Full Documentation

See: **RICE_DATASET_INTEGRATION.md** for:
- Complete API reference for all 8 endpoints
- Full curl examples
- Python code examples
- Troubleshooting guide
- Frontend integration suggestions

## 🔧 Configuration

The dataset path is in `backend/.env`:

```env
RICE_DATASET_PATH=C:\Users\bolla\Downloads\RICE_DATASET\RICE1
```

To use a different dataset path, just update this line and restart the server.

## 📊 Dataset Details

- **Location:** `C:\Users\bolla\Downloads\RICE_DATASET\RICE1`
- **Structure:**
  - `cloud/` - 500 satellite images with clouds (0.png to 499.png)
  - `label/` - 500 corresponding ground truth labels (0.png to 499.png)
- **Format:** PNG images, RGB color
- **Use:** Cloud detection and removal training/testing

## ✅ Verification

After starting the server, verify everything works:

```bash
# Test 1: Check dataset is loaded
curl http://localhost:8000/api/rice/info

# Test 2: List samples
curl "http://localhost:8000/api/rice/samples?limit=5"

# Test 3: Download a sample cloud image
curl http://localhost:8000/api/rice/sample/0/cloud > sample_0_cloud.png

# Test 4: Download corresponding label
curl http://localhost:8000/api/rice/sample/0/label > sample_0_label.png

# Test 5: Process a sample
curl -X POST http://localhost:8000/api/rice/process/0

# Test 6: Check status (use job_id from test 5)
curl http://localhost:8000/api/status/<job_id>
```

## 🎓 What You Can Now Do

1. **Browse Dataset** - List and view all 500 samples via API
2. **Process Images** - Run each sample through cloud removal pipeline
3. **Batch Processing** - Process multiple samples in parallel
4. **Download Results** - Get original, cloud-free, mask, and confidence images
5. **Monitor Progress** - Poll job status to track processing

## 🚧 Next Steps

1. **Test the API** - Use the steps above to verify everything works
2. **Frontend UI** - Add a dataset browser page to your React frontend
3. **Batch Evaluation** - Process all 500 samples and evaluate results
4. **Model Training** - Use dataset to fine-tune the AI model

## 📞 Need Help?

Check these files for more info:
- **RICE_DATASET_INTEGRATION.md** - Detailed API documentation
- **backend/rice_dataset_examples.py** - Python usage examples
- **backend/dataset_loader.py** - Dataset code implementation
- **http://localhost:8000/docs** - Interactive API documentation

---

**You're all set! 🎉 Start the backend server and begin exploring your RICE dataset.**
