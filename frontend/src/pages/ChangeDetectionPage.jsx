import { useState } from "react";
import Starfield from "../components/Starfield";

const EVENTS = [
  { id:1, type:"Deforestation",   region:"Amazon Basin, Pará State",  date:"Jan 2024 vs Jul 2024", sev:"high", area:"1,240 ha", icon:"🌳", change:"+8.3% forest loss" },
  { id:2, type:"Urban Expansion", region:"Lagos Outskirts, Nigeria",  date:"Jun 2023 vs Jun 2024", sev:"med",  area:"670 ha",   icon:"🏙️", change:"+14.2% built-up"  },
  { id:3, type:"Crop Health",     region:"Punjab, India",             date:"Oct 2024 vs Dec 2024", sev:"low",  area:"3,800 ha", icon:"🌾", change:"NDVI −0.12"       },
  { id:4, type:"Flood Impact",    region:"Bangladesh Delta",          date:"Aug 2024 vs Sep 2024", sev:"high", area:"9,200 ha",   icon:"🌊", change:"Inundation +29%"  },
  { id:5, type:"Glacier Retreat", region:"Karakoram Range, Pakistan", date:"2020 vs 2024",          sev:"high", area:"420 ha",   icon:"🏔️", change:"−4.8 km² ice"    },
];

const SEV = {
  high: { color:"#ef4444", label:"Critical",  bg:"rgba(239,68,68,0.15)",  border:"rgba(239,68,68,0.3)"  },
  med:  { color:"#f59e0b", label:"Moderate",  bg:"rgba(245,158,11,0.15)", border:"rgba(245,158,11,0.3)" },
  low:  { color:"#00d4b4", label:"Low",       bg:"rgba(0,212,180,0.15)",  border:"rgba(0,212,180,0.3)"  },
};

export default function ChangeDetectionPage({ navigate }) {
  const [selected, setSelected] = useState(null);
  const [filter,   setFilter]   = useState("all");

  const types    = ["all", "Deforestation", "Urban Expansion", "Crop Health", "Flood Impact", "Glacier Retreat"];
  const filtered = filter === "all" ? EVENTS : EVENTS.filter(e => e.type === filter);

  return (
    <div style={{ position:"relative", zIndex:1, paddingTop:64, minHeight:"100vh" }}>
      <Starfield />

      <div style={{ maxWidth:1200, margin:"0 auto", padding:"60px 24px" }}>

        {/* Header */}
        <div style={{ marginBottom:44 }}>
          <span style={{
            display:"inline-flex", padding:"3px 12px", borderRadius:100,
            background:"rgba(245,158,11,0.15)",
            border:"1px solid rgba(245,158,11,0.3)",
            fontFamily:"Space Mono, monospace",
            fontSize:10, color:"#f59e0b", marginBottom:14,
          }}>Change Detection</span>
          <h1 style={{
            fontFamily:"Syne, sans-serif",
            fontSize:"clamp(22px, 4vw, 48px)",
            fontWeight:800, letterSpacing:"-0.03em", marginBottom:10,
          }}>Multi-Temporal Analysis</h1>
          <p style={{ color:"#7fa8c4", maxWidth:500, fontSize:15 }}>
            Compare cloud-free satellite images over time to detect
            environmental and land-use changes.
          </p>
        </div>

        {/* Stats */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))",
          gap:14, marginBottom:32,
        }}>
          {[
            { val:"5",        label:"Active Events",     color:"#60a5fa" },
            { val:"3",        label:"Critical Alerts",   color:"#ef4444" },
            { val:"15,330 ha",label:"Area Monitored",    color:"#00d4b4" },
            { val:"Live",     label:"Update Frequency",  color:"#f59e0b" },
          ].map(s => (
            <div key={s.label} className="glass"
              style={{ borderRadius:14, padding:"18px" }}>
              <div style={{
                fontFamily:"Syne, sans-serif", fontSize:22,
                fontWeight:800, color:s.color, marginBottom:4,
              }}>{s.val}</div>
              <div style={{ fontSize:11, color:"#4a6b85" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1.3fr", gap:24 }}>

          {/* Event list */}
          <div>
            {/* Filter buttons */}
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:16 }}>
              {types.map(t => (
                <button
                  key={t}
                  onClick={() => setFilter(t)}
                  style={{
                    padding:"4px 12px", borderRadius:8, border:"none",
                    background: filter === t
                      ? "rgba(0,212,180,0.15)" : "rgba(255,255,255,0.04)",
                    borderWidth:1, borderStyle:"solid",
                    borderColor: filter === t
                      ? "rgba(0,212,180,0.4)" : "rgba(255,255,255,0.08)",
                    color: filter === t ? "#00d4b4" : "#7fa8c4",
                    fontFamily:"Space Mono, monospace",
                    fontSize:10, cursor:"pointer", transition:"all 0.2s",
                  }}
                >{t === "all" ? "All Events" : t}</button>
              ))}
            </div>

            {filtered.map(ev => {
              const s          = SEV[ev.sev];
              const isSelected = selected?.id === ev.id;
              return (
                <div
                  key={ev.id}
                  className="glass"
                  style={{
                    borderRadius:14, padding:"14px",
                    marginBottom:10, cursor:"pointer",
                    border: isSelected
                      ? "1px solid rgba(0,212,180,0.4)"
                      : "1px solid rgba(255,255,255,0.06)",
                    transition:"all 0.2s",
                  }}
                  onClick={() => setSelected(isSelected ? null : ev)}
                  onMouseOver={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.06)")}
                  onMouseOut={e  => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                >
                  <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <span style={{ fontSize:26 }}>{ev.icon}</span>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:4 }}>
                        <span style={{
                          fontFamily:"Syne, sans-serif",
                          fontSize:13, fontWeight:700,
                        }}>{ev.type}</span>
                        <span style={{
                          padding:"2px 8px", borderRadius:100,
                          background:s.bg, border:`1px solid ${s.border}`,
                          fontSize:9, color:s.color,
                          fontFamily:"Space Mono, monospace",
                        }}>{s.label}</span>
                      </div>
                      <div style={{
                        fontSize:11, color:"#4a6b85",
                        marginBottom:4, overflow:"hidden",
                        textOverflow:"ellipsis", whiteSpace:"nowrap",
                      }}>{ev.region}</div>
                      <div style={{ display:"flex", gap:14 }}>
                        <span style={{
                          fontFamily:"Space Mono, monospace",
                          fontSize:10, color:"#7fa8c4",
                        }}>{ev.date}</span>
                        <span style={{
                          fontFamily:"Space Mono, monospace",
                          fontSize:10, color:s.color,
                        }}>{ev.change}</span>
                      </div>
                    </div>
                    <div style={{ textAlign:"right", flexShrink:0 }}>
                      <div style={{
                        fontFamily:"Syne, sans-serif",
                        fontSize:12, fontWeight:700, color:"#00d4b4",
                      }}>{ev.area}</div>
                      <div style={{ fontSize:10, color:"#4a6b85" }}>affected</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detail panel */}
          <div>
            {selected ? (
              <div className="glass" style={{
                borderRadius:20, padding:"24px",
                border:"1px solid rgba(0,212,180,0.2)",
              }}>
                <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:20 }}>
                  <span style={{ fontSize:32 }}>{selected.icon}</span>
                  <div>
                    <div style={{
                      fontFamily:"Syne, sans-serif",
                      fontSize:18, fontWeight:800,
                    }}>{selected.type}</div>
                    <div style={{ fontSize:13, color:"#4a6b85" }}>{selected.region}</div>
                  </div>
                </div>

                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {[
                    ["Time Period",  selected.date],
                    ["Area",         selected.area],
                    ["Change",       selected.change],
                    ["Severity",     SEV[selected.sev].label],
                    ["AI Method",    "Temporal diff + CNN"],
                    ["Confidence",   "87.4%"],
                  ].map(([k, v]) => (
                    <div key={k} style={{
                      padding:"10px", borderRadius:9,
                      background:"rgba(255,255,255,0.03)",
                    }}>
                      <div style={{
                        fontFamily:"Space Mono, monospace",
                        fontSize:9, color:"#4a6b85",
                        letterSpacing:"0.08em", marginBottom:4,
                      }}>{k.toUpperCase()}</div>
                      <div style={{ fontSize:13, fontWeight:600 }}>{v}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display:"flex", gap:10, marginTop:20 }}>
                  <button style={{
                    flex:1, padding:"10px", borderRadius:10, border:"none",
                    background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                    color:"#020817", fontFamily:"Syne, sans-serif",
                    fontWeight:700, fontSize:12, cursor:"pointer",
                  }}>View Full Report →</button>
                  <button style={{
                    flex:1, padding:"10px", borderRadius:10,
                    background:"transparent",
                    border:"1px solid rgba(255,255,255,0.1)",
                    color:"#7fa8c4", fontFamily:"Syne, sans-serif",
                    fontWeight:700, fontSize:12, cursor:"pointer",
                  }}>Export Data</button>
                </div>
              </div>
            ) : (
              <div className="glass" style={{
                borderRadius:20, padding:"40px",
                textAlign:"center",
              }}>
                <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>📍</div>
                <div style={{ color:"#4a6b85", fontSize:14 }}>
                  Click any event on the left to view detailed analysis
                </div>
              </div>
            )}

            {/* Upload CTA */}
            <div className="glass" style={{
              borderRadius:18, padding:"22px 24px",
              marginTop:16,
              display:"flex", alignItems:"center",
              justifyContent:"space-between", flexWrap:"wrap", gap:14,
            }}>
              <div>
                <div style={{
                  fontFamily:"Syne, sans-serif",
                  fontSize:15, fontWeight:700, marginBottom:4,
                }}>Run Your Own Analysis</div>
                <div style={{ fontSize:12, color:"#4a6b85" }}>
                  Upload two images from different dates
                </div>
              </div>
              <button
                onClick={() => navigate("upload")}
                style={{
                  padding:"10px 22px", borderRadius:10, border:"none",
                  background:"linear-gradient(135deg, #00d4b4, #0891b2)",
                  color:"#020817", fontFamily:"Syne, sans-serif",
                  fontWeight:700, fontSize:13, cursor:"pointer",
                }}
              >Upload Pair →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
