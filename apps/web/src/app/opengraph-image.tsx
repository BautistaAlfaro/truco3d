import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Liar's Truco — No es suerte. Es saber mentir. 1 de diciembre de 2026.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", color: "#f5e6ca", background: "radial-gradient(circle at 82% 60%, #51301e 0%, #19110b 36%, #090a09 77%)", padding: 55, fontFamily: "Arial, sans-serif", position: "relative" }}>
      <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", fontSize: 24, letterSpacing: 2, color: "#f5e6ca", fontWeight: 900 }}>
        <span>LIAR'S TRUCO</span><span style={{ fontSize: 15, color: "#ff9b54" }}>01.12.2026 · ARGENTINA</span>
      </div>
      <div style={{ display: "flex", height: 2, width: "100%", backgroundColor: "#73513a", marginTop: 24 }} />
      <div style={{ display: "flex", flexDirection: "column", marginTop: 64 }}>
        <div style={{ color: "#d6ac7d", fontSize: 19, letterSpacing: 4, marginBottom: 17 }}>TRUCO ARGENTINO · MULTIJUGADOR 3D</div>
        <div style={{ fontWeight: 900, fontSize: 98, lineHeight: 1.04, letterSpacing: -3 }}>NO ES SUERTE.</div>
        <div style={{ fontWeight: 900, fontSize: 90, lineHeight: 1.06, letterSpacing: -3, color: "#ff9b54" }}>ES SABER MENTIR.</div>
      </div>
      <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 22 }}>
        <span>Una mesa. Cuatro amigos. Ninguna excusa.</span>
        <span style={{ color: "#ff9b54", fontWeight: 900 }}>JUGÁ GRATIS · 1V1 / 2V2</span>
      </div>
      <div style={{ position: "absolute", right: 47, bottom: 155, display: "flex", transform: "rotate(-12deg)", opacity: .25, border: "2px solid #ff9b54", borderRadius: 12, width: 90, height: 136, alignItems: "center", justifyContent: "center", fontSize: 60, color: "#ff9b54" }}>♠</div>
    </div>,
    { ...size }
  );
}
