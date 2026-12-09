import { ImageResponse } from "next/og";

// Tarjeta que se ve al compartir el enlace en WhatsApp, Instagram, X, iMessage, etc.
export const alt = "FRONTI — El Lápiz Endiamantau";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 38%, #14213d 0%, #02040a 70%)",
          color: "#f4f1ea",
          letterSpacing: 18,
        }}
      >
        <svg width="70" height="62" viewBox="0 0 70 62">
          <polygon points="14,0 56,0 70,18 35,62 0,18" fill="#9ad7ff" />
          <polygon points="14,0 56,0 70,18 0,18" fill="#d6efff" />
          <polygon points="0,18 70,18 35,62" fill="#5fb4ee" />
        </svg>
        <div style={{ display: "flex", fontSize: 168, fontWeight: 700, marginTop: 10 }}>FRONTI</div>
        <div style={{ display: "flex", fontSize: 38, letterSpacing: 10, color: "#d8c28a", marginTop: 6 }}>EL LÁPIZ ENDIAMANTAU</div>
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 8, color: "#8a93a6", marginTop: 40 }}>FRONTIOFFICIAL.COM</div>
      </div>
    ),
    { ...size },
  );
}
