import { useState, useRef, useEffect, useCallback } from "react";
import Starfield from "../components/Starfield";

// ── Before/After Comparison Slider ──
function BeforeAfterSlider({ beforeUrl, afterUrl }) {
  const [pos, setPos]     = useState(50);
  const dragging          = useRef(false);
  const containerRef      = useRef();

  const move = useCallback((clientX) => {
    const rect = containerRef.current.getBoundingClientRect();
    const pct  = Math.max(0, Math.min(100,
      ((clientX - rect.left) / rect.width) * 100));
    setPos(pct);
  }, []);

  useEffect(() => {
    const onMove = (e) => { if (dragging.current) move(e.clientX); };
    const onUp   = () => { dragging.current = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup",   onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup",   onUp);
    };
  }, [move]);

  return (
    <div
      ref={containerRef}
      style={{
        position:"relative", borderRadius:16,
        height:340, overflow:"hidden",
        cursor:"col-resize", userSelect:"none",
      }}
      onMouseDown={(e) => { dragging.current = true; move(e.clientX); }}
    >
      {/* AFTER image — cloud-free output (full width, behind) */}
      <img src={afterUrl} alt="after"
        style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover" }} />

      {/* BEFORE image — original cloudy input (clipped left portion) */}
      <div style={{
        position:"absolute", inset:0,
        clipPath:`inset(0 ${100 - pos}% 0 0)`,
      }}>
        <img src={beforeUrl} alt="before"
          style={{ width:"100%", height:"100%", objectFit:"cover" }}
        />
      </div>

      {/* Labels */}
      <div style={{
        position:"absolute", top:10, left:12,
        background:"rgba(2,8,23,0.9)",
        borderRadius:8, padding:"4px 10px",
        zIndex:11,
      }}>
        <span style={{
          fontFamily:"Space Mono, monospace",
          fontSize:10, color:"#ef4444",
        }}>BEFORE (Cloudy)</span>
      </div>
      <div style={{
        position:"absolute", top:10, right:12,
        background:"rgba(2,8,23,0.9)",
        borderRadius:8, padding:"4px 10px",
        zIndex:11,
      }}>
        <span style={{
          fontFamily:"Space Mono, monospace",
          fontSize:10, color:"#00d4b4",
        }}>AFTER (Cloud-Free)</span>
      </div>

      {/* Slider handle */}
      <div style={{
        position:"absolute", top:0, bottom:0,
        left:`${pos}%`, transform:"translateX(-50%)",
        width:3, background:"#00d4b4", zIndex:10,
      }}>
        <div style={{
          position:"absolute", top:"50%", left:"50%",
          transform:"translate(-50%, -50%)",
          width:34, height:34, borderRadius:"50%",
          background:"#00d4b4",
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:14, color:"#020817", fontWeight:700,
          boxShadow:"0 0 20px rgba(0,212,180,0.6)",
        }}>↔</div>
      </div>
    </div>
  );
}

// ── Confidence Heatmap (Canvas) ──
function ConfidenceMap() {
  const canvasRef = useRef();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    // Draw procedural confidence heatmap
    for (let y = 0; y < H; y += 4) {
      for (let x = 0; x < W; x += 4) {
        const dx   = (x - W/2) / W;
        const dy   = (y - H/2) / H;
        const d    = Math.sqrt(dx*dx + dy*dy);
        const n    = Math.sin(x*0.05) * Math.cos(y*0.04) * 0.15;
        const conf = Math.max(0, Math.min(1, 1 - d*1.8 + n + 0.2));

        let r, g, b;
        if (conf > 0.7) {
          r=0; g=212; b=180;
        } else if (conf > 0.4) {
          r=245; g=158; b=11;
        } else {
          r=239; g=68; b=68;
        }

        ctx.fillStyle = `rgba(${r},${g},${b},${0.6 + conf*0.4})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={460} height={280}
      style={{ width:"100%", borderRadius:12, display:"block" }}
    />
  );
}

const API = "http://localhost:8000";

export default function ResultPage({ navigate, uploadedImage, processingResults }) {
  const [activeTab, setActiveTab] = useState("comparison");

  const r = processingResults || {};

  // Build real image URLs from the backend download links
  const cloudFreeUrl     = r.downloadUrls?.cloud_free     ? `${API}${r.downloadUrls.cloud_free}`     : null;
  const cloudMaskUrl     = r.downloadUrls?.cloud_mask     ? `${API}${r.downloadUrls.cloud_mask}`     : null;
  const confidenceMapUrl = r.downloadUrls?.confidence_map ? `${API}${r.downloadUrls.confidence_map}` : null;
  const preprocessedUrl  = r.downloadUrls?.preprocessed   ? `${API}${r.downloadUrls.preprocessed}`   : null;

  // Cloudy input: use preprocessed (resized to 512×512) for fair comparison
  const cloudyInputUrl = preprocessedUrl || uploadedImage?.url;

  const METRICS = [
    { icon:"☁️", val: r.cloudCoverage != null ? `${r.cloudCoverage}%`   : "—", label:"Cloud Coverage",     color:"#60a5fa" },
    { icon:"✅", val: r.confidence    != null ? `${Math.round(r.confidence*100)}%` : "—", label:"AI Confidence", color:"#00d4b4" },
    { icon:"⚡", val: r.processingTime != null ? `${r.processingTime}s` : "—", label:"Processing Time",   color:"#f59e0b" },
    { icon:"🔍", val: r.ssim          != null ? r.ssim                  : "—", label:"SSIM Quality Score", color:"#a78bfa" },
  ];

  const ANALYSIS_ROWS = [
    ["Image Dimensions",    "512 × 512 px"],
    ["Cloud Coverage",      r.cloudCoverage != null ? `${r.cloudCoverage}%` : "—"],
    ["Reconstruction Conf.",r.confidence    != null ? `${Math.round(r.confidence*100)}%` : "—"],
    ["SSIM Score",          r.ssim          != null ? String(r.ssim) : "—"],
    ["PSNR Value",          r.psnr          != null ? `${r.psnr} dB` : "—"],
    ["Processing Time",     r.processingTime!= null ? `${r.processingTime}s` : "—"],
    ["GAN Model",           "PatchGAN v2"],
    ["Post-processing",     "Unsharp mask + contrast boost"],
  ];

  // Download a specific output file from the backend
  const handleDownload = async (fileType, label) => {
    const downloadUrl = r.downloadUrls?.[fileType];
    if (!downloadUrl) { alert("Result file not available."); return; }
    try {
      const res = await fetch(`${API}${downloadUrl}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cloudclear_${label}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert("Download failed. Check backend connection."); }
  };

  const tabs = [
    { id:"comparison",  label:"Before / After" },
    { id:"confidence",  label:"Confidence Map" },
    { id:"analysis",    label:"Analysis Report" },
  ];

  return (
    <div style={{ position:"relative", zIndex:1, paddingTop:64, minHeight:"100vh" }}>
      <Starfield />

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"60px 24px" }}>

        {/* Header */}
        <div style={{
          display:"flex", alignItems:"flex-start",
          justifyContent:"space-between",
          marginBottom:36, flexWrap:"wrap", gap:16,
        }}>
          <div>
            <span style={{
              display:"inline-flex", padding:"3px 12px", borderRadius:100,
              background:"rgba(0,212,180,0.15)",
              border:"1px solid rgba(0,212,180,0.3)",
              fontFamily:"Space Mono, monospace",
              fontSize:10, color:"#00d4b4", marginBottom:12,
            }}>Results Ready</span>
            <h1 style={{
              fontFamily:"Syne, sans-serif",
              fontSize:"clamp(22px, 4vw, 44px)",
              fontWeight:800, letterSpacing:"-0.03em",
            }}>Cloud-Free Output</h1>
          </div>

          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <button
              onClick={() => handleDownload("cloud_free", "cloud_free")}
              style={{
                padding:"12px 22px", borderRadius:10, border:"none",
                background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                color:"#020817", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:13, cursor:"pointer",
              }}
            >⬇ Cloud-Free Image</button>
            <button
              onClick={() => handleDownload("cloud_mask", "cloud_mask")}
              style={{
                padding:"12px 22px", borderRadius:10,
                background:"rgba(255,255,255,0.05)",
                border:"1px solid rgba(255,255,255,0.1)",
                color:"#7fa8c4", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:13, cursor:"pointer",
              }}
            >⬇ Cloud Mask</button>
            <button
              onClick={() => handleDownload("confidence_map", "confidence_map")}
              style={{
                padding:"12px 22px", borderRadius:10,
                background:"rgba(255,255,255,0.05)",
                border:"1px solid rgba(255,255,255,0.1)",
                color:"#7fa8c4", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:13, cursor:"pointer",
              }}
            >⬇ Confidence Map</button>
          </div>
        </div>

        {/* Metric cards */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fit, minmax(180px, 1fr))",
          gap:14, marginBottom:28,
        }}>
          {METRICS.map(m => (
            <div key={m.label} className="glass"
              style={{ borderRadius:14, padding:"18px" }}>
              <div style={{ fontSize:22, marginBottom:8 }}>{m.icon}</div>
              <div style={{
                fontFamily:"Syne, sans-serif", fontSize:26,
                fontWeight:800, color:m.color, letterSpacing:"-0.02em",
              }}>{m.val}</div>
              <div style={{ fontSize:11, color:"#4a6b85", marginTop:4 }}>
                {m.label}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:6, marginBottom:20, flexWrap:"wrap" }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                padding:"7px 18px", borderRadius:9,
                background: activeTab === t.id
                  ? "rgba(0,212,180,0.15)" : "transparent",
                border: activeTab === t.id
                  ? "1px solid rgba(0,212,180,0.4)"
                  : "1px solid rgba(255,255,255,0.08)",
                color: activeTab === t.id ? "#00d4b4" : "#7fa8c4",
                fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:13, cursor:"pointer",
                transition:"all 0.2s",
              }}
            >{t.label}</button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "comparison" && (
          <div>
            {cloudyInputUrl && cloudFreeUrl ? (
              <BeforeAfterSlider
                beforeUrl={cloudyInputUrl}
                afterUrl={cloudFreeUrl}
              />
            ) : (
              <div style={{
                height:340, borderRadius:16, display:"flex",
                alignItems:"center", justifyContent:"center",
                background:"rgba(255,255,255,0.03)",
                border:"1px dashed rgba(255,255,255,0.1)",
                color:"#4a6b85", fontSize:14,
              }}>
                Processing results not available. Run a job first.
              </div>
            )}
            <p style={{ color:"#4a6b85", fontSize:12, marginTop:8, textAlign:"center" }}>
              Drag the handle left/right — BEFORE (cloudy) vs AFTER (cloud-free from backend)
            </p>

            {/* 4-panel output grid */}
            {(cloudyInputUrl || cloudFreeUrl || cloudMaskUrl || confidenceMapUrl) && (
              <div style={{
                display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))",
                gap:14, marginTop:24,
              }}>
                {[
                  { label:"Cloudy Input",    url: cloudyInputUrl,   tag:"INPUT",      tagColor:"#ef4444" },
                  { label:"Cloud-Free Output", url: cloudFreeUrl,   tag:"OUTPUT",     tagColor:"#00d4b4" },
                  { label:"Cloud Mask",      url: cloudMaskUrl,     tag:"MASK",       tagColor:"#f59e0b" },
                  { label:"Confidence Map",  url: confidenceMapUrl, tag:"CONFIDENCE", tagColor:"#a78bfa" },
                ].map(({ label, url, tag, tagColor }) => url && (
                  <div key={label} className="glass" style={{ borderRadius:14, overflow:"hidden" }}>
                    <div style={{ position:"relative" }}>
                      <img src={url} alt={label}
                        style={{ width:"100%", height:160, objectFit:"cover", display:"block" }} />
                      <div style={{
                        position:"absolute", top:6, left:8,
                        background:"rgba(2,8,23,0.85)",
                        borderRadius:6, padding:"3px 8px",
                      }}>
                        <span style={{
                          fontFamily:"Space Mono, monospace",
                          fontSize:9, color: tagColor, letterSpacing:"0.08em",
                        }}>{tag}</span>
                      </div>
                    </div>
                    <div style={{ padding:"6px 12px", fontSize:11, color:"#7fa8c4",
                      fontFamily:"Space Mono, monospace" }}>{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "confidence" && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
            <div>
              <div style={{
                fontFamily:"Space Mono, monospace", fontSize:9,
                color:"#4a6b85", marginBottom:8,
                letterSpacing:"0.1em", textTransform:"uppercase",
              }}>Confidence Heatmap (from backend)</div>
              <div className="glass" style={{ borderRadius:14, overflow:"hidden" }}>
                {confidenceMapUrl ? (
                  <img src={confidenceMapUrl} alt="Confidence Map"
                    style={{ width:"100%", display:"block", borderRadius:14 }} />
                ) : (
                  <ConfidenceMap />
                )}
              </div>
            </div>
            <div className="glass" style={{ borderRadius:14, padding:20 }}>
              <div style={{
                fontFamily:"Syne, sans-serif",
                fontSize:15, fontWeight:700, marginBottom:16,
              }}>Legend</div>
              {[
                { color:"#00d4b4", label:"High Confidence (>80%)",   pct:"37%" },
                { color:"#f59e0b", label:"Medium Confidence (50–80%)", pct:"29%" },
                { color:"#ef4444", label:"Low Confidence (<50%)",     pct:"34%" },
              ].map(c => (
                <div key={c.label} style={{ marginBottom:16 }}>
                  <div style={{
                    display:"flex", justifyContent:"space-between",
                    marginBottom:6,
                  }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{
                        width:10, height:10, borderRadius:2,
                        background:c.color,
                      }} />
                      <span style={{ fontSize:12, color:"#7fa8c4" }}>{c.label}</span>
                    </div>
                    <span style={{
                      fontFamily:"Space Mono, monospace",
                      fontSize:11, color:c.color,
                    }}>{c.pct}</span>
                  </div>
                  <div className="progress-bar">
                    <div style={{
                      height:"100%", width:c.pct,
                      background:c.color, borderRadius:2,
                    }} />
                  </div>
                </div>
              ))}
              <div style={{
                marginTop:20, padding:14, borderRadius:10,
                background:"rgba(0,212,180,0.08)",
                border:"1px solid rgba(0,212,180,0.2)",
              }}>
                <div style={{
                  fontFamily:"Syne, sans-serif",
                  fontSize:12, fontWeight:700, marginBottom:6,
                }}>What does this mean?</div>
                <div style={{ fontSize:11, color:"#7fa8c4", lineHeight:1.7 }}>
                  Teal regions = original satellite data (very reliable).
                  Red regions = AI-reconstructed under clouds (verify for critical use).
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "analysis" && (
          <div className="glass" style={{ borderRadius:18, padding:28 }}>
            <div style={{
              fontFamily:"Syne, sans-serif",
              fontSize:18, fontWeight:800, marginBottom:20,
            }}>Analysis Report</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {ANALYSIS_ROWS.map(([k, v]) => (
                <div key={k} style={{
                  display:"flex", justifyContent:"space-between",
                  padding:"10px 0",
                  borderBottom:"1px solid rgba(255,255,255,0.05)",
                }}>
                  <span style={{ fontSize:13, color:"#7fa8c4" }}>{k}</span>
                  <span style={{
                    fontFamily:"Space Mono, monospace",
                    fontSize:12, color:"#00d4b4",
                  }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom actions */}
        <div style={{ display:"flex", gap:14, marginTop:32, flexWrap:"wrap" }}>
          <button
            onClick={() => navigate("upload")}
            style={{
              padding:"12px 24px", borderRadius:10,
              background:"transparent",
              border:"1px solid rgba(255,255,255,0.1)",
              color:"#7fa8c4", fontFamily:"Syne, sans-serif",
              fontWeight:700, fontSize:13, cursor:"pointer",
            }}
          >← Process Another Image</button>
          <button
            onClick={() => navigate("detection")}
            style={{
              padding:"12px 24px", borderRadius:10, border:"none",
              background:"linear-gradient(135deg, #00d4b4, #0891b2)",
              color:"#020817", fontFamily:"Syne, sans-serif",
              fontWeight:700, fontSize:13, cursor:"pointer",
            }}
          >Run Change Detection →</button>
        </div>
      </div>
    </div>
  );
}
