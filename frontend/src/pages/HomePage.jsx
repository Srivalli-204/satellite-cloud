import Starfield from "../components/Starfield";

// Pipeline steps data
const PIPELINE = [
  { step:"01", icon:"📤", title:"Upload",        detail:"Landsat / Sentinel-2" },
  { step:"02", icon:"🔧", title:"Preprocess",    detail:"Resize, Denoise, Normalize" },
  { step:"03", icon:"🧠", title:"CNN Features",  detail:"ResNet-50 encoder" },
  { step:"04", icon:"☁️", title:"U-Net Mask",    detail:"Cloud segmentation" },
  { step:"05", icon:"✨", title:"GAN Removal",   detail:"Terrain reconstruction" },
  { step:"06", icon:"📡", title:"SAR Fusion",    detail:"Radar data integration" },
  { step:"07", icon:"📊", title:"Output",        detail:"Cloud-free + Confidence map" },
];

// Use case cards
const USE_CASES = [
  { icon:"🌾", title:"Agriculture",    desc:"Monitor crops during monsoon seasons" },
  { icon:"🌳", title:"Deforestation",  desc:"Detect illegal forest clearing" },
  { icon:"🏙️", title:"Urban Planning", desc:"Track city expansion year-round" },
  { icon:"🌊", title:"Flood Response", desc:"Map disaster areas through clouds" },
];

export default function HomePage({ navigate }) {
  return (
    <div style={{ position:"relative", zIndex:1, paddingTop:64 }}>
      <Starfield />

      {/* ── HERO SECTION ── */}
      <section style={{
        minHeight:"100vh", display:"flex",
        alignItems:"center", padding:"0 24px",
      }}>
        <div style={{ maxWidth:1200, margin:"0 auto", padding:"80px 0" }}>

          {/* Badge */}
          <div className="fade-in delay-1" style={{ marginBottom:20 }}>
            <span style={{
              display:"inline-flex", alignItems:"center", gap:6,
              padding:"4px 14px", borderRadius:100,
              background:"rgba(0,212,180,0.15)",
              border:"1px solid rgba(0,212,180,0.3)",
              fontFamily:"Space Mono, monospace",
              fontSize:10, color:"#00d4b4",
              letterSpacing:"0.08em", textTransform:"uppercase",
            }}>
              <span style={{ width:6, height:6, borderRadius:"50%",
                             background:"#00d4b4", display:"inline-block" }} />
              Advanced Earth Observation
            </span>
          </div>

          {/* Headline */}
          <h1
            className="fade-in delay-2"
            style={{
              fontFamily:"Syne, sans-serif",
              fontSize:"clamp(44px, 7vw, 88px)",
              fontWeight:800, lineHeight:1.0,
              letterSpacing:"-0.03em", marginBottom:24,
            }}
          >
            See Through<br />
            <span className="gradient-text">Every Cloud.</span>
          </h1>

          {/* Subtitle */}
          <p
            className="fade-in delay-3"
            style={{
              fontSize:19, color:"#7fa8c4",
              maxWidth:540, lineHeight:1.7, marginBottom:44,
            }}
          >
            CloudClear uses CNN + U-Net + GAN deep learning to remove clouds
            from satellite imagery — revealing Earth for agriculture, forestry,
            and urban intelligence.
          </p>

          {/* Buttons */}
          <div style={{ display:"flex", gap:14, flexWrap:"wrap", marginBottom:64 }}>
            <button
              onClick={() => navigate("upload")}
              style={{
                padding:"16px 36px", borderRadius:12, border:"none",
                background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                color:"#020817", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:15, cursor:"pointer",
                transition:"all 0.3s",
              }}
              onMouseOver={e => {
                e.target.style.transform = "translateY(-2px)";
                e.target.style.boxShadow = "0 12px 40px rgba(0,212,180,0.4)";
              }}
              onMouseOut={e => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "none";
              }}
            >
              Start Removing Clouds →
            </button>
            <button
              onClick={() => navigate("detection")}
              style={{
                padding:"16px 36px", borderRadius:12,
                background:"transparent",
                border:"1px solid rgba(0,212,180,0.4)",
                color:"#00d4b4", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:15, cursor:"pointer",
                transition:"all 0.3s",
              }}
            >
              View Change Detection
            </button>
          </div>

          {/* Stats row */}
          <div style={{ display:"flex", gap:48, flexWrap:"wrap" }}>
            {[
              { val:"94.2%", label:"Cloud detection accuracy" },
              { val:"<30s",  label:"Average processing time" },
              { val:"Free",  label:"Open source datasets" },
            ].map(s => (
              <div key={s.label}>
                <div style={{
                  fontFamily:"Syne, sans-serif", fontSize:30,
                  fontWeight:800, color:"#00d4b4",
                }}>{s.val}</div>
                <div style={{ fontSize:12, color:"#4a6b85", marginTop:4 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PIPELINE SECTION ── */}
      <section style={{
        padding:"100px 24px",
        background:"rgba(0,0,0,0.2)",
      }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ marginBottom:48 }}>
            <div style={{
              display:"inline-flex", padding:"4px 12px",
              borderRadius:100,
              background:"rgba(96,165,250,0.15)",
              border:"1px solid rgba(96,165,250,0.3)",
              fontFamily:"Space Mono, monospace",
              fontSize:10, color:"#60a5fa",
              marginBottom:14,
            }}>Pipeline Architecture</div>
            <h2 style={{
              fontFamily:"Syne, sans-serif",
              fontSize:"clamp(28px, 4vw, 48px)",
              fontWeight:800, letterSpacing:"-0.02em",
            }}>How It Works</h2>
          </div>

          <div style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fit, minmax(130px, 1fr))",
            gap:14,
          }}>
            {PIPELINE.map((p) => (
              <div
                key={p.step}
                className="glass"
                style={{
                  borderRadius:16, padding:"20px 14px",
                  textAlign:"center", cursor:"default",
                  transition:"all 0.25s",
                }}
                onMouseOver={e => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.borderColor = "rgba(0,212,180,0.3)";
                }}
                onMouseOut={e => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
                }}
              >
                <div style={{
                  fontFamily:"Space Mono, monospace",
                  fontSize:9, color:"#00d4b4",
                  letterSpacing:"0.1em", marginBottom:10,
                }}>STEP {p.step}</div>
                <div style={{ fontSize:28, marginBottom:10 }}>{p.icon}</div>
                <div style={{
                  fontFamily:"Syne, sans-serif",
                  fontSize:13, fontWeight:700, marginBottom:6,
                }}>{p.title}</div>
                <div style={{ fontSize:11, color:"#4a6b85" }}>{p.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── USE CASES ── */}
      <section style={{ padding:"100px 24px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <h2 style={{
            fontFamily:"Syne, sans-serif",
            fontSize:"clamp(28px, 4vw, 48px)",
            fontWeight:800, letterSpacing:"-0.02em",
            textAlign:"center", marginBottom:48,
          }}>Real-World Applications</h2>

          <div style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))",
            gap:20,
          }}>
            {USE_CASES.map(u => (
              <div
                key={u.title}
                className="glass"
                style={{ borderRadius:20, padding:"36px 24px", textAlign:"center" }}
              >
                <div style={{ fontSize:48, marginBottom:16 }}>{u.icon}</div>
                <div style={{
                  fontFamily:"Syne, sans-serif",
                  fontSize:18, fontWeight:700, marginBottom:8,
                }}>{u.title}</div>
                <div style={{ fontSize:13, color:"#4a6b85" }}>{u.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ── */}
      <section style={{ padding:"80px 24px 120px" }}>
        <div style={{ maxWidth:700, margin:"0 auto", textAlign:"center" }}>
          <div
            className="glass"
            style={{
              padding:"60px 40px", borderRadius:28,
              border:"1px solid rgba(0,212,180,0.2)",
            }}
          >
            <h2 style={{
              fontFamily:"Syne, sans-serif",
              fontSize:"clamp(28px, 4vw, 48px)",
              fontWeight:800, letterSpacing:"-0.02em", marginBottom:16,
            }}>
              Ready to Clear the{" "}
              <span className="gradient-text">Clouds?</span>
            </h2>
            <p style={{ color:"#7fa8c4", marginBottom:36, fontSize:15 }}>
              Upload your satellite image and get a cloud-free result in seconds.
            </p>
            <button
              onClick={() => navigate("upload")}
              style={{
                padding:"18px 48px", borderRadius:14, border:"none",
                background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                color:"#020817", fontFamily:"Syne, sans-serif",
                fontWeight:700, fontSize:16, cursor:"pointer",
              }}
            >
              Launch Cloud Removal →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
