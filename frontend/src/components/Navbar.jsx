import { useTheme } from "../context/ThemeContext";

const navLinks = [
  { id: "home",      label: "Home" },
  { id: "upload",    label: "Upload" },
  { id: "detection", label: "Change Detection" },
];

export default function Navbar({ currentPage, navigate }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <nav
      className="glass"
      style={{
        position: "fixed", top: 0, left: 0, right: 0,
        zIndex: 1000,
        background: "var(--nav-bg)",
        borderBottom: "1px solid rgba(0,212,180,0.1)",
        padding: "0 24px",
      }}
    >
      <div style={{
        maxWidth: 1200, margin: "0 auto",
        display: "flex", alignItems: "center",
        justifyContent: "space-between", height: 64,
      }}>

        {/* Logo */}
        <button
          onClick={() => navigate("home")}
          style={{ background: "none", border: "none", cursor: "pointer",
                   display: "flex", alignItems: "center", gap: 10 }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: "linear-gradient(135deg, #00d4b4, #0891b2)",
            display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 18,
          }}>🛰️</div>
          <div>
            <div style={{
              fontFamily: "Syne, sans-serif", fontSize: 16,
              fontWeight: 800, color: "var(--text-primary)",
            }}>
              CloudClear
            </div>
            <div style={{
              fontFamily: "Space Mono, monospace", fontSize: 9,
              color: "var(--text-dim)", letterSpacing: "0.12em",
            }}>SATELLITE INTELLIGENCE</div>
          </div>
        </button>

        {/* Nav Links + Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => navigate(link.id)}
              style={{
                background: currentPage === link.id
                  ? "rgba(0,212,180,0.12)" : "transparent",
                border: currentPage === link.id
                  ? "1px solid rgba(0,212,180,0.3)"
                  : "1px solid transparent",
                color: currentPage === link.id ? "var(--teal)" : "var(--text-muted)",
                fontFamily: "Syne, sans-serif",
                fontWeight: 600, fontSize: 13,
                padding: "6px 16px", borderRadius: 8,
                cursor: "pointer", transition: "all 0.2s",
              }}
            >
              {link.label}
            </button>
          ))}

          {/* ── Theme Toggle ── */}
          <button
            id="theme-toggle"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            style={{
              marginLeft: 8,
              width: 40, height: 40,
              borderRadius: "50%",
              border: "1px solid var(--border-teal)",
              background: isDark ? "rgba(0,212,180,0.08)" : "rgba(0,127,110,0.10)",
              color: "var(--teal)",
              fontSize: 18,
              cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.3s",
              flexShrink: 0,
            }}
            onMouseOver={e => { e.currentTarget.style.background = isDark ? "rgba(0,212,180,0.18)" : "rgba(0,127,110,0.2)"; }}
            onMouseOut={e => { e.currentTarget.style.background = isDark ? "rgba(0,212,180,0.08)" : "rgba(0,127,110,0.10)"; }}
          >
            {isDark ? "☀️" : "🌙"}
          </button>

          {/* CTA Button */}
          <button
            onClick={() => navigate("upload")}
            style={{
              marginLeft: 8, padding: "8px 20px", borderRadius: 8,
              background: "linear-gradient(135deg, #00d4b4, #0891b2)",
              border: "none", color: "#020817",
              fontFamily: "Syne, sans-serif", fontWeight: 700,
              fontSize: 13, cursor: "pointer",
              transition: "all 0.3s",
            }}
            onMouseOver={e => e.target.style.opacity = "0.85"}
            onMouseOut={e => e.target.style.opacity = "1"}
          >
            Launch Analysis →
          </button>
        </div>
      </div>
    </nav>
  );
}

