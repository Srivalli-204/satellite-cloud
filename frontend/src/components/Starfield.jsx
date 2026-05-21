import { useMemo } from "react";

// Generates animated starfield + color orbs in background
export default function Starfield() {
  // Create 100 random stars — useMemo prevents regenerating on every render
  const stars = useMemo(() => {
    return Array.from({ length: 100 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,        // % position left
      y: Math.random() * 100,        // % position top
      size: Math.random() * 2 + 0.5, // px size
      duration: (Math.random() * 4 + 2).toFixed(1), // animation seconds
      opacity: (Math.random() * 0.5 + 0.1).toFixed(2),
    }));
  }, []);

  return (
    <>
      {/* Color blob top-right */}
      <div
        className="orb"
        style={{
          width: 600, height: 600,
          background: "radial-gradient(circle, rgba(0,212,180,0.1) 0%, transparent 70%)",
          top: -200, right: -100,
          animation: "drift 20s ease-in-out infinite alternate",
        }}
      />
      {/* Color blob bottom-left */}
      <div
        className="orb"
        style={{
          width: 500, height: 500,
          background: "radial-gradient(circle, rgba(29,78,216,0.12) 0%, transparent 70%)",
          bottom: -150, left: -100,
          animation: "drift 25s ease-in-out infinite alternate-reverse",
        }}
      />
      {/* Stars */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        {stars.map((star) => (
          <div
            key={star.id}
            style={{
              position: "absolute",
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              background: "white",
              borderRadius: "50%",
              opacity: star.opacity,
              animation: `pulse-ring ${star.duration}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </>
  );
}
