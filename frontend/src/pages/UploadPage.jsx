import { useState, useRef, useCallback, useEffect } from "react";
import Starfield from "../components/Starfield";

const API = "http://localhost:8000";

// Tabs: "upload" | "rice" | "demo"
const TABS = [
  { id: "upload", label: "📤 Upload File" },
  { id: "rice",   label: "🌾 RICE Dataset" },
  { id: "demo",   label: "🌍 Demo Images" },
];

const DEMO_IMAGES = [
  {
    id: "amazon",
    label: "Amazon Basin",
    desc: "Heavy cloud cover — tropical rainforest",
    emoji: "🌳",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Amazon_rainforest_from_space.jpg/640px-Amazon_rainforest_from_space.jpg",
  },
  {
    id: "egypt",
    label: "Nile Delta, Egypt",
    desc: "Partial cloud — arid terrain",
    emoji: "🏜️",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Egypt_from_orbit.jpg/640px-Egypt_from_orbit.jpg",
  },
  {
    id: "nepal",
    label: "Himalayan Range",
    desc: "Dense cloud — mountain terrain",
    emoji: "🏔️",
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Nepal_seen_from_ISS.jpg/640px-Nepal_seen_from_ISS.jpg",
  },
];

export default function UploadPage({ navigate, setUploadedImage, uploadedImage }) {
  const [activeTab, setActiveTab]       = useState("rice");
  const [dragOver, setDragOver]         = useState(false);
  const [selectedDemo, setSelectedDemo] = useState(null);
  const [preview, setPreview]           = useState(null);
  const [fileName, setFileName]         = useState("");
  const [error, setError]               = useState("");
  const fileInputRef = useRef();

  // ── RICE state ──
  const [riceInfo, setRiceInfo]         = useState(null);
  const [riceSamples, setRiceSamples]   = useState([]);
  const [riceLoading, setRiceLoading]   = useState(false);
  const [riceError, setRiceError]       = useState("");
  const [riceSelected, setRiceSelected] = useState(null);
  const [ricePage, setRicePage]         = useState(0);
  const PAGE_SIZE = 12;

  // Load Rice dataset info
  useEffect(() => {
    fetch(`${API}/api/rice/info`)
      .then(r => r.json())
      .then(data => {
        if (data.available) setRiceInfo(data);
        else setRiceError("RICE dataset not available on server.");
      })
      .catch(() => setRiceError("Could not connect to backend."));
  }, []);

  // Load Rice samples list
  useEffect(() => {
    if (!riceInfo) return;
    setRiceLoading(true);
    fetch(`${API}/api/rice/samples`)
      .then(r => r.json())
      .then(data => { setRiceSamples(data.samples || []); setRiceLoading(false); })
      .catch(() => { setRiceError("Failed to load samples."); setRiceLoading(false); });
  }, [riceInfo]);

  // Paginated slice
  const totalPages = Math.ceil(riceSamples.length / PAGE_SIZE);
  const currentSamples = riceSamples.slice(ricePage * PAGE_SIZE, (ricePage + 1) * PAGE_SIZE);

  // Select a Rice sample
  const handleRiceSelect = (sample) => {
    setRiceSelected(sample.index);
    const url = `${API}/api/rice/sample/${sample.index}/cloud`;
    setPreview(url);
    setFileName(`RICE Sample #${sample.index}`);
    setUploadedImage({
      url,
      name: `rice_sample_${sample.index}.png`,
      source: "rice",
      riceIndex: sample.index,
    });
    setError("");
  };

  // Handle uploaded file
  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, TIF).");
      return;
    }
    setError("");
    setSelectedDemo(null);
    setRiceSelected(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    setFileName(file.name);
    setUploadedImage({ url, name: file.name, source: "upload" });
  }, [setUploadedImage]);

  const handleDemo = (demo) => {
    setSelectedDemo(demo.id);
    setRiceSelected(null);
    setPreview(demo.url);
    setFileName(demo.label);
    setUploadedImage({ url: demo.url, name: demo.label, source: "demo" });
    setError("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleProceed = () => {
    if (!uploadedImage) {
      setError("Please select or upload an image first.");
      return;
    }
    navigate("processing");
  };

  // ── Shared preview panel ──
  const PreviewPanel = () => preview ? (
    <div className="glass" style={{ borderRadius:16, overflow:"hidden", marginTop:16 }}>
      <div style={{ position:"relative" }}>
        <img
          src={preview}
          alt="preview"
          style={{ width:"100%", height:200, objectFit:"cover", display:"block" }}
        />
        <div className="scan-line" />
        <div style={{
          position:"absolute", bottom:8, left:8,
          background:"rgba(2,8,23,0.9)", borderRadius:8, padding:"4px 10px",
        }}>
          <span style={{ fontFamily:"Space Mono, monospace", fontSize:10, color:"#00d4b4" }}>
            PREVIEW LOADED
          </span>
        </div>
      </div>
      <div style={{ padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:12, color:"#7fa8c4" }}>{fileName}</span>
        <span style={{
          padding:"3px 10px", borderRadius:100,
          background:"rgba(0,212,180,0.15)", border:"1px solid rgba(0,212,180,0.3)",
          fontSize:10, color:"#00d4b4", fontFamily:"Space Mono, monospace",
        }}>Ready</span>
      </div>
    </div>
  ) : null;

  return (
    <div style={{ position:"relative", zIndex:1, paddingTop:64, minHeight:"100vh" }}>
      <Starfield />

      <div style={{ maxWidth:960, margin:"0 auto", padding:"60px 24px" }}>

        {/* Header */}
        <div style={{ marginBottom:36 }}>
          <span style={{
            display:"inline-flex", padding:"3px 12px", borderRadius:100,
            background:"rgba(0,212,180,0.15)", border:"1px solid rgba(0,212,180,0.3)",
            fontFamily:"Space Mono, monospace", fontSize:10, color:"#00d4b4", marginBottom:14,
          }}>Step 1 of 3</span>
          <h1 style={{
            fontFamily:"Syne, sans-serif", fontSize:"clamp(28px, 5vw, 52px)",
            fontWeight:800, letterSpacing:"-0.03em", marginBottom:10,
          }}>Upload Satellite Image</h1>
          <p style={{ color:"#7fa8c4", fontSize:16 }}>
            Upload your own image, browse the RICE dataset (500 real cloudy satellite images), or use a demo.
          </p>
        </div>

        {/* Tab bar */}
        <div style={{ display:"flex", gap:8, marginBottom:28 }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                padding:"10px 20px", borderRadius:10, border:"none", cursor:"pointer",
                fontFamily:"Syne, sans-serif", fontWeight:700, fontSize:13,
                transition:"all 0.2s",
                background: activeTab === t.id
                  ? "linear-gradient(135deg, #00d4b4, #0891b2)"
                  : "rgba(255,255,255,0.05)",
                color: activeTab === t.id ? "#020817" : "#7fa8c4",
                boxShadow: activeTab === t.id ? "0 4px 16px rgba(0,212,180,0.3)" : "none",
              }}
            >{t.label}</button>
          ))}
        </div>

        {/* ── TAB: UPLOAD ── */}
        {activeTab === "upload" && (
          <div style={{ maxWidth:520 }}>
            <div
              style={{
                border: dragOver ? "2px dashed rgba(0,212,180,0.8)" : "2px dashed rgba(0,212,180,0.3)",
                borderRadius:20, padding:"56px 24px", textAlign:"center", cursor:"pointer",
                background: dragOver ? "rgba(0,212,180,0.04)" : "transparent",
                transition:"all 0.3s",
              }}
              onClick={() => fileInputRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }}
                onChange={(e) => handleFile(e.target.files[0])} />
              <div style={{ fontSize:52, marginBottom:14 }}>
                {preview && !selectedDemo && !riceSelected ? "✅" : "📤"}
              </div>
              {preview && !selectedDemo && !riceSelected ? (
                <>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, color:"#00d4b4", marginBottom:4 }}>{fileName}</div>
                  <div style={{ fontSize:12, color:"#4a6b85" }}>Image loaded — ready to process</div>
                </>
              ) : (
                <>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, marginBottom:8 }}>Drop image here</div>
                  <div style={{ fontSize:13, color:"#4a6b85", marginBottom:14 }}>PNG, JPG, TIF, GeoTIFF supported</div>
                  <span style={{
                    padding:"6px 18px", borderRadius:100, background:"rgba(0,212,180,0.15)",
                    border:"1px solid rgba(0,212,180,0.3)", fontSize:12, color:"#00d4b4",
                    fontFamily:"Space Mono, monospace",
                  }}>Browse Files</span>
                </>
              )}
            </div>
            <PreviewPanel />
          </div>
        )}

        {/* ── TAB: RICE DATASET ── */}
        {activeTab === "rice" && (
          <div>
            {/* Dataset info bar */}
            {riceInfo && (
              <div style={{
                display:"flex", gap:16, flexWrap:"wrap", marginBottom:20,
                padding:"12px 18px", borderRadius:12,
                background:"rgba(0,212,180,0.06)", border:"1px solid rgba(0,212,180,0.15)",
              }}>
                {[
                  ["Total Samples", riceInfo.total_samples],
                  ["Format", riceInfo.sample_format],
                  ["Dataset", "RICE 1"],
                ].map(([k, v]) => (
                  <div key={k} style={{ marginRight:24 }}>
                    <div style={{ fontSize:10, color:"#4a6b85", fontFamily:"Space Mono, monospace",
                      textTransform:"uppercase", letterSpacing:"0.08em" }}>{k}</div>
                    <div style={{ fontSize:14, fontWeight:700, color:"#00d4b4" }}>{v}</div>
                  </div>
                ))}
                <div style={{ marginLeft:"auto", display:"flex", alignItems:"center" }}>
                  <span style={{
                    padding:"4px 14px", borderRadius:100, background:"rgba(0,212,180,0.15)",
                    border:"1px solid rgba(0,212,180,0.3)", fontSize:11, color:"#00d4b4",
                    fontFamily:"Space Mono, monospace",
                  }}>✅ Connected</span>
                </div>
              </div>
            )}

            {riceError && (
              <div style={{
                padding:"12px 18px", borderRadius:12, background:"rgba(239,68,68,0.1)",
                border:"1px solid rgba(239,68,68,0.3)", color:"#ef4444", fontSize:14, marginBottom:16,
              }}>⚠️ {riceError}</div>
            )}

            {riceLoading && (
              <div style={{ textAlign:"center", padding:40, color:"#7fa8c4" }}>
                Loading samples...
              </div>
            )}

            {/* Thumbnail grid */}
            {!riceLoading && currentSamples.length > 0 && (
              <>
                <div style={{
                  display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(140px, 1fr))", gap:12, marginBottom:18,
                }}>
                  {currentSamples.map((sample) => {
                    const isSelected = riceSelected === sample.index;
                    return (
                      <div
                        key={sample.index}
                        onClick={() => handleRiceSelect(sample)}
                        style={{
                          borderRadius:12, overflow:"hidden", cursor:"pointer",
                          border: isSelected ? "2px solid #00d4b4" : "2px solid rgba(255,255,255,0.06)",
                          transition:"all 0.2s",
                          transform: isSelected ? "scale(1.03)" : "scale(1)",
                          boxShadow: isSelected ? "0 0 16px rgba(0,212,180,0.4)" : "none",
                          background:"rgba(10,20,40,0.8)",
                        }}
                      >
                        <div style={{ position:"relative" }}>
                          <img
                            src={`${API}/api/rice/sample/${sample.index}/cloud`}
                            alt={`Sample ${sample.index}`}
                            style={{ width:"100%", height:100, objectFit:"cover", display:"block" }}
                            loading="lazy"
                          />
                          {isSelected && (
                            <div style={{
                              position:"absolute", inset:0,
                              background:"rgba(0,212,180,0.15)",
                              display:"flex", alignItems:"center", justifyContent:"center",
                            }}>
                              <span style={{ fontSize:28 }}>✓</span>
                            </div>
                          )}
                        </div>
                        <div style={{ padding:"6px 8px" }}>
                          <div style={{
                            fontFamily:"Space Mono, monospace", fontSize:10,
                            color: isSelected ? "#00d4b4" : "#7fa8c4",
                          }}>#{sample.index}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                <div style={{ display:"flex", justifyContent:"center", alignItems:"center", gap:12 }}>
                  <button
                    onClick={() => setRicePage(p => Math.max(0, p - 1))}
                    disabled={ricePage === 0}
                    style={{
                      padding:"8px 18px", borderRadius:8, border:"none", cursor:"pointer",
                      background:"rgba(255,255,255,0.08)", color:"#e8f4f8",
                      fontFamily:"Space Mono, monospace", fontSize:12,
                      opacity: ricePage === 0 ? 0.4 : 1,
                    }}
                  >← Prev</button>
                  <span style={{ fontFamily:"Space Mono, monospace", fontSize:12, color:"#7fa8c4" }}>
                    Page {ricePage + 1} / {totalPages}
                  </span>
                  <button
                    onClick={() => setRicePage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={ricePage === totalPages - 1}
                    style={{
                      padding:"8px 18px", borderRadius:8, border:"none", cursor:"pointer",
                      background:"rgba(255,255,255,0.08)", color:"#e8f4f8",
                      fontFamily:"Space Mono, monospace", fontSize:12,
                      opacity: ricePage === totalPages - 1 ? 0.4 : 1,
                    }}
                  >Next →</button>
                </div>

                {/* Selected preview */}
                {riceSelected !== null && preview && (
                  <div style={{ marginTop:20, display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                    <div className="glass" style={{ borderRadius:14, overflow:"hidden" }}>
                      <div style={{
                        padding:"8px 12px", fontFamily:"Space Mono, monospace",
                        fontSize:9, color:"#4a6b85", letterSpacing:"0.1em",
                        textTransform:"uppercase",
                      }}>Cloudy Input</div>
                      <img
                        src={`${API}/api/rice/sample/${riceSelected}/cloud`}
                        alt="cloud"
                        style={{ width:"100%", height:160, objectFit:"cover", display:"block" }}
                      />
                    </div>
                    <div className="glass" style={{ borderRadius:14, overflow:"hidden" }}>
                      <div style={{
                        padding:"8px 12px", fontFamily:"Space Mono, monospace",
                        fontSize:9, color:"#4a6b85", letterSpacing:"0.1em",
                        textTransform:"uppercase",
                      }}>Ground Truth Label</div>
                      <img
                        src={`${API}/api/rice/sample/${riceSelected}/label`}
                        alt="label"
                        style={{ width:"100%", height:160, objectFit:"cover", display:"block" }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── TAB: DEMO ── */}
        {activeTab === "demo" && (
          <div style={{ maxWidth:520 }}>
            <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:16 }}>
              {DEMO_IMAGES.map((d) => {
                const isSelected = selectedDemo === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => handleDemo(d)}
                    style={{
                      background: isSelected ? "rgba(0,212,180,0.12)" : "rgba(255,255,255,0.03)",
                      border: isSelected ? "1px solid rgba(0,212,180,0.4)" : "1px solid rgba(255,255,255,0.08)",
                      borderRadius:12, padding:"12px 14px", cursor:"pointer",
                      display:"flex", alignItems:"center", gap:12,
                      transition:"all 0.2s", textAlign:"left",
                    }}
                  >
                    <span style={{ fontSize:22 }}>{d.emoji}</span>
                    <div style={{ flex:1 }}>
                      <div style={{
                        fontFamily:"Syne, sans-serif", fontSize:13, fontWeight:700,
                        color: isSelected ? "#00d4b4" : "#e8f4f8",
                      }}>{d.label}</div>
                      <div style={{ fontSize:11, color:"#4a6b85" }}>{d.desc}</div>
                    </div>
                    {isSelected && <span style={{ color:"#00d4b4", fontSize:16 }}>✓</span>}
                  </button>
                );
              })}
            </div>
            <PreviewPanel />
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            marginTop:16, padding:"12px 18px", borderRadius:12,
            background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)",
            color:"#ef4444", fontSize:14,
          }}>⚠️ {error}</div>
        )}

        {/* Proceed button */}
        <div style={{ display:"flex", justifyContent:"flex-end", marginTop:40 }}>
          <button
            onClick={handleProceed}
            style={{
              padding:"16px 40px", borderRadius:12, border:"none",
              background:"linear-gradient(135deg, #00d4b4, #0891b2)",
              color:"#020817", fontFamily:"Syne, sans-serif",
              fontWeight:700, fontSize:15, cursor:"pointer",
              opacity: uploadedImage ? 1 : 0.5,
              transition:"all 0.3s",
              boxShadow: uploadedImage ? "0 8px 24px rgba(0,212,180,0.3)" : "none",
            }}
          >
            Begin AI Processing →
          </button>
        </div>
      </div>
    </div>
  );
}
