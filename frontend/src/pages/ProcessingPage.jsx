import { useState, useEffect, useRef } from "react";
import Starfield from "../components/Starfield";

const API = "http://localhost:8000";

const STEPS = [
  { icon:"🔧", title:"Image Preprocessing",   color:"#60a5fa",
    subs:["Resizing to 512×512","Gaussian noise removal","Normalizing [0,1]","CLAHE contrast enhance"], dur:2500 },
  { icon:"🧠", title:"CNN Feature Extraction", color:"#a78bfa",
    subs:["Loading ResNet-50 encoder","Extracting layer 1 features","Extracting layer 2 features","Feature maps complete"], dur:3000 },
  { icon:"☁️", title:"U-Net Cloud Detection",  color:"#00d4b4",
    subs:["Encoder downsampling","Skip connections active","Decoder upsampling","Cloud mask generated"], dur:2800 },
  { icon:"📡", title:"SAR Data Fusion",        color:"#f59e0b",
    subs:["Fetching Sentinel-1 SAR","Co-registering images","Coherence computation","Ground truth injected"], dur:2000 },
  { icon:"✨", title:"GAN Cloud Removal",      color:"#ff6b6b",
    subs:["Generator forward pass","Discriminator feedback","Inpainting cloud regions","Texture refinement done"], dur:3500 },
  { icon:"🎨", title:"Post-Processing",      color:"#34d399",
    subs:["Artifact removal","Edge smoothing","Color consistency","Unsharp mask sharpening"], dur:1800 },
  { icon:"📊", title:"Confidence Map",         color:"#00d4b4",
    subs:["Per-pixel uncertainty","Interpolating scores","Rendering heatmap","Finalizing output package"], dur:1600 },
];

// Map backend status strings to step indices
const STATUS_TO_STEP = {
  queued: -1, preprocessing: 0, cnn: 1, unet: 2, sar: 3, gan: 4, postprocess: 5, confidence: 6,
};

export default function ProcessingPage({ navigate, uploadedImage, setProcessingResults }) {
  const [currentStep, setCurrentStep]   = useState(-1);
  const [completedSteps, setCompleted]  = useState([]);
  const [subStepIdx, setSubStepIdx]     = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [overallPct, setOverallPct]     = useState(0);
  const [logs, setLogs]                 = useState([]);
  const [done, setDone]                 = useState(false);
  const [jobResult, setJobResult]       = useState(null);
  const [apiError, setApiError]         = useState("");
  const logRef    = useRef();
  const pollRef   = useRef();
  const isDoneRef = useRef(false); // guard against race condition

  // Auto-scroll console log
  useEffect(() => {
    if (logRef.current)
      logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const addLog = (msg, type = "info") => {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}:${String(now.getSeconds()).padStart(2,"0")}`;
    setLogs(prev => [...prev, { msg, type, t }]);
  };

  // Animate substeps for a given step index
  const animateSubSteps = (stepIdx) => {
    const step = STEPS[stepIdx];
    let subI = 0;
    const iv = setInterval(() => {
      subI = Math.min(subI + 1, step.subs.length - 1);
      setSubStepIdx(subI);
    }, 600);
    return iv;
  };

  useEffect(() => {
    if (!uploadedImage) return;
    addLog("Connecting to CloudClear AI backend...", "info");

    // ── Submit job ──
    const submit = async () => {
      try {
        let jobId;

        if (uploadedImage.source === "rice") {
          // RICE dataset: trigger backend processing by sample index
          addLog(`🌾 Submitting RICE sample #${uploadedImage.riceIndex} to backend...`, "info");
          const res = await fetch(`${API}/api/rice/process/${uploadedImage.riceIndex}`, { method: "POST" });
          const data = await res.json();
          if (!res.ok) throw new Error(data.detail || "Failed to start RICE job");
          jobId = data.job_id;
          addLog(`✅ Job created: ${jobId.slice(0, 8)}...`, "success");

        } else if (uploadedImage.source === "upload") {
          // File upload: fetch the blob and POST it
          addLog("📤 Uploading image to backend...", "info");
          const blobRes = await fetch(uploadedImage.url);
          const blob = await blobRes.blob();
          const form = new FormData();
          form.append("file", blob, uploadedImage.name);
          const res = await fetch(`${API}/api/upload`, { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.detail || "Upload failed");
          jobId = data.job_id;
          addLog(`✅ Upload complete. Job: ${jobId.slice(0, 8)}...`, "success");

        } else {
          // Demo image: fetch from URL and upload
          addLog("🌍 Fetching demo image...", "info");
          const blobRes = await fetch(uploadedImage.url);
          const blob = await blobRes.blob();
          const form = new FormData();
          form.append("file", blob, uploadedImage.name || "demo.png");
          const res = await fetch(`${API}/api/upload`, { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.detail || "Upload failed");
          jobId = data.job_id;
          addLog(`✅ Demo image submitted. Job: ${jobId.slice(0, 8)}...`, "success");
        }

        // ── Poll for status ──
        let prevStatus = "";
        let subIv = null;

        pollRef.current = setInterval(async () => {
          try {
            const statusRes = await fetch(`${API}/api/status/${jobId}`);
            const status = await statusRes.json();

            // Update overall progress
            setOverallPct(Math.round((status.progress || 0) * 100));

            // Map backend step to UI step
            const stepIdx = STATUS_TO_STEP[status.status] ?? -1;
            if (stepIdx >= 0 && stepIdx !== currentStep) {
              // Mark previous steps complete
              setCompleted(prev => {
                const newCompleted = [];
                for (let i = 0; i < stepIdx; i++) newCompleted.push(i);
                return newCompleted;
              });
              setCurrentStep(stepIdx);
              setSubStepIdx(0);
              setStepProgress(0);
              if (subIv) clearInterval(subIv);
              subIv = animateSubSteps(stepIdx);
              addLog(`▶ ${STEPS[stepIdx]?.title || status.status}`, "info");
            }

            // Log backend message if changed
            if (status.message && status.message !== prevStatus) {
              addLog(`  ${status.message}`, "info");
              prevStatus = status.message;
            }

            // Animate step progress bar
            setStepProgress(prev => Math.min(prev + 8, 95));

            if (status.status === "done") {
              // Guard: only handle "done" once even if multiple callbacks fire
              if (isDoneRef.current) return;
              isDoneRef.current = true;
              clearInterval(pollRef.current);
              if (subIv) clearInterval(subIv);
              setCompleted([0, 1, 2, 3, 4, 5, 6]);
              setCurrentStep(-1);
              setStepProgress(100);
              setOverallPct(100);
              setDone(true);
              setJobResult(status);
              const m = status.result?.metrics || {};
              setProcessingResults({
                jobId,
                cloudCoverage: m.cloud_coverage_percent ?? 0,
                confidence: m.reconstruction_confidence ?? 0,
                processingTime: m.processing_time_seconds ?? 0,
                ssim: m.ssim_score ?? 0,
                psnr: m.psnr_db ?? 0,
                downloadUrls: status.download_urls || {},
                result: status.result,
              });
              addLog("✅ Pipeline complete! Cloud-free image ready.", "success");
            } else if (status.status === "error") {
              if (isDoneRef.current) return;
              isDoneRef.current = true;
              clearInterval(pollRef.current);
              if (subIv) clearInterval(subIv);
              setApiError(status.message || "Processing failed");
              addLog(`❌ Error: ${status.message}`, "warn");
            }
          } catch (e) {
            if (!isDoneRef.current)
              addLog(`⚠ Poll error: ${e.message}`, "warn");
          }
        }, 1000);

      } catch (e) {
        setApiError(e.message);
        addLog(`❌ ${e.message}`, "warn");
      }
    };

    submit();
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  return (
    <div style={{ position:"relative", zIndex:1, paddingTop:64, minHeight:"100vh" }}>
      <Starfield />

      <div style={{ maxWidth:1000, margin:"0 auto", padding:"60px 24px" }}>

        {/* Header */}
        <div style={{ marginBottom:36 }}>
          <span style={{
            display:"inline-flex", padding:"3px 12px", borderRadius:100,
            background:"rgba(0,212,180,0.15)",
            border:"1px solid rgba(0,212,180,0.3)",
            fontFamily:"Space Mono, monospace",
            fontSize:10, color:"#00d4b4", marginBottom:12,
          }}>Step 2 of 3</span>
          <h1 style={{
            fontFamily:"Syne, sans-serif",
            fontSize:"clamp(22px, 4vw, 40px)",
            fontWeight:800, letterSpacing:"-0.03em", marginBottom:8,
          }}>AI Processing Pipeline</h1>
          <p style={{ color:"#7fa8c4" }}>
            Your image is being analyzed through 7 deep learning stages...
          </p>
        </div>

        {/* Overall progress */}
        <div className="glass" style={{ borderRadius:14, padding:"18px 22px", marginBottom:24 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{
              fontFamily:"Space Mono, monospace",
              fontSize:10, color:"#4a6b85", letterSpacing:"0.08em",
            }}>OVERALL PROGRESS</span>
            <span style={{
              fontFamily:"Space Mono, monospace",
              fontSize:11, color:"#00d4b4",
            }}>{Math.round(overallPct)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width:`${overallPct}%` }} />
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>

          {/* Pipeline steps list */}
          <div>
            {STEPS.map((step, i) => {
              const isActive    = currentStep === i && !done;
              const isDone      = completedSteps.includes(i);
              const isPending   = !isActive && !isDone;

              return (
                <div
                  key={i}
                  className="glass"
                  style={{
                    borderRadius:13, padding:"13px 16px",
                    marginBottom:8,
                    border: isActive
                      ? `1px solid ${step.color}40`
                      : isDone
                      ? "1px solid rgba(0,212,180,0.2)"
                      : "1px solid rgba(255,255,255,0.06)",
                    opacity: isPending ? 0.4 : 1,
                    transition:"all 0.3s",
                  }}
                >
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    {/* Icon */}
                    <div style={{
                      width:32, height:32, borderRadius:8, flexShrink:0,
                      background: isDone
                        ? "rgba(0,212,180,0.2)"
                        : isActive ? `${step.color}20` : "rgba(255,255,255,0.05)",
                      border: `1px solid ${isDone ? "rgba(0,212,180,0.4)" : isActive ? `${step.color}60` : "transparent"}`,
                      display:"flex", alignItems:"center",
                      justifyContent:"center", fontSize:16,
                    }}>
                      {isDone ? "✓" : step.icon}
                    </div>

                    {/* Text */}
                    <div style={{ flex:1 }}>
                      <div style={{
                        fontFamily:"Syne, sans-serif", fontSize:12,
                        fontWeight:700,
                        color: isDone ? "#00d4b4" : isActive ? step.color : "#7fa8c4",
                      }}>{step.title}</div>
                      {isActive && (
                        <div style={{ fontSize:10, color:"#4a6b85", marginTop:2 }}>
                          {step.subs[subStepIdx]}
                        </div>
                      )}
                    </div>

                    {/* Spinner */}
                    {isActive && (
                      <div style={{
                        width:16, height:16, flexShrink:0,
                        border:"2px solid transparent",
                        borderTop:`2px solid ${step.color}`,
                        borderRadius:"50%",
                        animation:"spin 0.8s linear infinite",
                      }} />
                    )}
                  </div>

                  {/* Step progress bar */}
                  {isActive && (
                    <div className="progress-bar" style={{ marginTop:8 }}>
                      <div style={{
                        height:"100%",
                        width:`${stepProgress}%`,
                        background:`linear-gradient(90deg, ${step.color}, ${step.color}99)`,
                        borderRadius:2,
                        transition:"width 0.3s ease",
                      }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: image + console */}
          <div>
            {/* Live image */}
            {uploadedImage && (
              <div className="glass" style={{ borderRadius:16, overflow:"hidden", marginBottom:16 }}>
                <div style={{ position:"relative" }}>
                  <img
                    src={uploadedImage.url}
                    alt="processing"
                    style={{
                      width:"100%", height:190,
                      objectFit:"cover", display:"block",
                      filter: done ? "none"
                        : `hue-rotate(${currentStep * 15}deg) saturate(1.2)`,
                      transition:"filter 1s ease",
                    }}
                  />
                  {!done && <div className="scan-line" />}
                  <div style={{
                    position:"absolute", top:8, left:8,
                    background:"rgba(2,8,23,0.9)",
                    borderRadius:8, padding:"4px 10px",
                  }}>
                    <span style={{
                      fontFamily:"Space Mono, monospace", fontSize:10,
                      color: done ? "#00d4b4" : "#f59e0b",
                    }}>{done ? "✓ PROCESSED" : "⚙ PROCESSING..."}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Console log */}
            <div style={{
              fontFamily:"Space Mono, monospace", fontSize:9,
              color:"#4a6b85", letterSpacing:"0.1em",
              textTransform:"uppercase", marginBottom:8,
            }}>System Log</div>
            <div
              ref={logRef}
              className="glass"
              style={{
                borderRadius:13, padding:14,
                height:200, overflowY:"auto",
                fontFamily:"Space Mono, monospace", fontSize:11,
              }}
            >
              {logs.map((log, i) => (
                <div key={i} style={{
                  marginBottom:3,
                  color: log.type === "success" ? "#00d4b4"
                       : log.type === "warn"    ? "#f59e0b"
                       : "#7fa8c4",
                }}>
                  <span style={{ color:"#4a6b85" }}>[{log.t}] </span>
                  {log.msg}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* API Error */}
        {apiError && (
          <div style={{
            marginTop:24, padding:"14px 18px", borderRadius:12,
            background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)",
            color:"#ef4444", fontSize:14,
          }}>❌ {apiError}</div>
        )}

        {/* Done panel */}
        {done && jobResult && (
          <div style={{ marginTop:40, textAlign:"center" }}>
            <div
              className="glass"
              style={{
                borderRadius:20, padding:"36px",
                border:"1px solid rgba(0,212,180,0.3)",
              }}
            >
              <div style={{ fontSize:48, marginBottom:14 }}>🎉</div>
              <div style={{
                fontFamily:"Syne, sans-serif",
                fontSize:22, fontWeight:800,
                color:"#00d4b4", marginBottom:8,
              }}>Processing Complete!</div>
              <p style={{ color:"#7fa8c4", marginBottom:8 }}>
                Cloud removal successful using real AI pipeline.
              </p>
              {jobResult.result?.metrics && (
                <div style={{
                  display:"flex", justifyContent:"center", gap:24,
                  marginBottom:24, flexWrap:"wrap",
                }}>
                  {[
                    ["Cloud Coverage", `${jobResult.result.metrics.cloud_coverage_percent}%`],
                    ["Confidence", `${(jobResult.result.metrics.reconstruction_confidence * 100).toFixed(0)}%`],
                    ["SSIM", jobResult.result.metrics.ssim_score],
                    ["Time", `${jobResult.result.metrics.processing_time_seconds}s`],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <div style={{ fontSize:10, color:"#4a6b85", fontFamily:"Space Mono, monospace",
                        textTransform:"uppercase", letterSpacing:"0.08em" }}>{k}</div>
                      <div style={{ fontSize:18, fontWeight:800, color:"#00d4b4",
                        fontFamily:"Syne, sans-serif" }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => navigate("results")}
                style={{
                  padding:"14px 36px", borderRadius:12, border:"none",
                  background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                  color:"#020817", fontFamily:"Syne, sans-serif",
                  fontWeight:700, fontSize:14, cursor:"pointer",
                  boxShadow:"0 8px 24px rgba(0,212,180,0.3)",
                }}
              >
                View Results & Download →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
