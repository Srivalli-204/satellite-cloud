const API_PREFIX = "http://localhost:8000/api";
const fileInput = document.getElementById("fileInput");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const statusPanel = document.getElementById("processing");
const statusText = document.getElementById("statusText");
const progressBar = document.getElementById("progressBar");
const logList = document.getElementById("logList");
const copyJobIdBtn = document.getElementById("copyJobIdBtn");
const resultsPanel = document.getElementById("results");
const resultLinks = document.getElementById("resultLinks");
const imageGrid = document.getElementById("imageGrid");
const resetBtn = document.getElementById("resetBtn");
const startBtn = document.getElementById("startBtn");

let currentJobId = null;
let pollTimer = null;

function setUploading(enabled) {
  uploadBtn.disabled = !enabled;
  fileInput.disabled = !enabled;
}

function logMessage(msg) {
  const item = document.createElement("li");
  item.textContent = `${new Date().toLocaleTimeString()}: ${msg}`;
  logList.appendChild(item);
  logList.scrollTop = logList.scrollHeight;
}

function setProgress(fraction) {
  const p = Math.min(100, Math.max(0, Math.round(fraction * 100)));
  progressBar.style.width = `${p}%`;
}

function showStatus(job) {
  statusPanel.hidden = false;
  statusPanel.scrollIntoView({ behavior: 'smooth' });
  statusText.textContent = `Status: ${job.status} | ${job.message || ""}`;
  setProgress(job.progress || 0);
  if (job.status === "done") {
    logMessage("Pipeline finished, rendering result links...");
    clearInterval(pollTimer);
    showResults(job);
  }
  if (job.status === "error") {
    logMessage(`Error: ${job.message}`);
    clearInterval(pollTimer);
    statusText.textContent = `Failed: ${job.message}`;
  }
}

function showResults(job) {
  resultsPanel.hidden = false;
  resultsPanel.scrollIntoView({ behavior: 'smooth' });
  const urls = job.download_urls || {
    cloud_free: `${API_PREFIX}/download/${job.job_id}/cloud_free`,
    cloud_mask: `${API_PREFIX}/download/${job.job_id}/cloud_mask`,
    confidence_map: `${API_PREFIX}/download/${job.job_id}/confidence_map`,
    preprocessed: `${API_PREFIX}/download/${job.job_id}/preprocessed`,
  };

  resultLinks.innerHTML = "";
  imageGrid.innerHTML = "";

  const entries = [
    ["Cloud Free", urls.cloud_free],
    ["Cloud Mask", urls.cloud_mask],
    ["Confidence Map", urls.confidence_map],
    ["Preprocessed", urls.preprocessed],
  ];

  entries.forEach(([label, href]) => {
    const link = document.createElement("a");
    link.textContent = `Download ${label}`;
    link.href = href;
    link.target = "_blank";
    link.rel = "noreferrer noopener";
    link.className = "button";
    link.style = "display:inline-block;margin-right:0.5rem;margin-bottom:0.5rem;";
    resultLinks.appendChild(link);

    const card = document.createElement("div");
    card.className = "image-card";
    card.innerHTML = `<div>${label}</div><img src='${href}' alt='${label}' onerror='this.style.opacity=.3;this.nextSibling?.remove?.()' />`;
    if (label === "Confidence Map") {
      card.innerHTML += `
        <div class="color-legend">
          <div class="legend-item"><span style="background: #ff0000;"></span> High Confidence</div>
          <div class="legend-item"><span style="background: #ffff00;"></span> Medium Confidence</div>
          <div class="legend-item"><span style="background: #00ff00;"></span> Low Confidence</div>
        </div>
      `;
    }
    imageGrid.appendChild(card);
  });
}

async function pollStatus(jobId) {
  try {
    const res = await fetch(`${API_PREFIX}/status/${jobId}`);
    if (!res.ok) throw new Error(`Status check failed: ${res.status}`);
    const job = await res.json();
    showStatus(job);
  } catch (err) {
    logMessage(`Poll error: ${err.message}`);
    clearInterval(pollTimer);
  }
}

uploadBtn.onclick = async () => {
  const file = fileInput.files[0];
  if (!file) {
    uploadStatus.textContent = "Select an image file first.";
    return;
  }

  uploadStatus.textContent = "Uploading...";
  setUploading(false);
  statusPanel.hidden = false;
  resultsPanel.hidden = true;
  logList.innerHTML = "";
  setProgress(0);

  const form = new FormData();
  form.append("file", file);

  try {
    const response = await fetch(`${API_PREFIX}/upload`, {
      method: "POST",
      body: form,
    });

    if (!response.ok) {
      const e = await response.text();
      throw new Error(`${response.status} ${response.statusText}: ${e}`);
    }

    const data = await response.json();
    currentJobId = data.job_id;
    uploadStatus.textContent = `Job created: ${currentJobId}`;
    logMessage("Job queued, starting poll...");
    copyJobIdBtn.hidden = false;
    copyJobIdBtn.onclick = () => navigator.clipboard.writeText(currentJobId);
    setProgress(0.05);

    pollStatus(currentJobId);
    pollTimer = setInterval(() => pollStatus(currentJobId), 1500);
  } catch (error) {
    const hint = !navigator.onLine
      ? "Offline: please check your network connection."
      : "Could not reach backend at http://localhost:8000. Is uvicorn running?";
    uploadStatus.textContent = `Upload failed: ${error.message} (${hint})`;
    logMessage(`Upload failed: ${error.message}`);
    setUploading(true);
  }
};

resetBtn.onclick = () => {
  currentJobId = null;
  statusPanel.hidden = true;
  resultsPanel.hidden = true;
  uploadStatus.textContent = "";
  logList.innerHTML = "";
  setProgress(0);
  setUploading(true);
  copyJobIdBtn.hidden = true;
};

const datasetBtn = document.getElementById("datasetBtn");

datasetBtn.onclick = async () => {
  uploadStatus.textContent = "Starting dataset processing...";
  statusPanel.hidden = false;
  resultsPanel.hidden = true;
  logList.innerHTML = "";
  setProgress(0);

  try {
    const response = await fetch(`${API_PREFIX}/batch-process-dataset`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const e = await response.text();
      throw new Error(`${response.status} ${response.statusText}: ${e}`);
    }

    const data = await response.json();
    uploadStatus.textContent = `Dataset processing started (${data.processed} files)`;
    logMessage(`Dataset jobs: ${data.job_ids.join(", ")}`);

    if (data.job_ids.length > 0) {
      // poll first job to keep UI live; user can check other ids manually
      currentJobId = data.job_ids[0];
      pollStatus(currentJobId);
      pollTimer = setInterval(() => pollStatus(currentJobId), 1500);
    } else {
      uploadStatus.textContent = "Dataset is empty or no valid dataset files found.";
      setUploading(true);
    }
  } catch (error) {
    uploadStatus.textContent = `Dataset processing failed: ${error.message}`;
    logMessage(`Dataset processing failed: ${error.message}`);
    setUploading(true);
  }
};

startBtn.onclick = () => {
  document.getElementById("upload").scrollIntoView({ behavior: 'smooth' });
};

// Navigation links
document.querySelectorAll('nav a').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    const target = document.getElementById(link.getAttribute('href').substring(1));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };
});
