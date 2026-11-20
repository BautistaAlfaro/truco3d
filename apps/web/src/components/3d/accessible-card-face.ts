import { Card } from "@liars-truco/shared";
import { accessibleSuitStyle } from "../../lib/card-accessibility";

export function drawAccessibleCardFace(ctx: CanvasRenderingContext2D, card: Card): void {
  const style = accessibleSuitStyle[card.suit];
  ctx.fillStyle = style.background; ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = style.foreground; ctx.lineWidth = 8; ctx.strokeRect(16, 16, 480, 736);
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) { ctx.translate(512, 768); ctx.rotate(Math.PI); }
    ctx.fillStyle = style.foreground; ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = "900 92px Arial, sans-serif"; ctx.fillText(String(card.value), 86, 34);
    ctx.font = "bold 24px Arial, sans-serif"; ctx.fillText(style.label, 86, 136);
    ctx.restore();
  }
  ctx.save(); ctx.translate(256, 384); ctx.strokeStyle = style.foreground; ctx.lineWidth = 15; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  if (style.shape === "ring") {
    ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
  } else if (style.shape === "cup") {
    ctx.moveTo(-86, -70); ctx.lineTo(86, -70); ctx.lineTo(54, 22); ctx.lineTo(0, 48); ctx.lineTo(-54, 22); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(0, 105); ctx.moveTo(-50, 105); ctx.lineTo(50, 105);
  } else if (style.shape === "blade") {
    ctx.moveTo(0, -120); ctx.lineTo(28, -55); ctx.lineTo(16, 55); ctx.lineTo(-16, 55); ctx.lineTo(-28, -55); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-62, 60); ctx.lineTo(62, 60); ctx.moveTo(0, 60); ctx.lineTo(0, 118);
  } else {
    ctx.moveTo(-55, 100); ctx.lineTo(55, -100); ctx.stroke();
    for (const [x, y] of [[-34, 45], [0, -5], [28, -55]]) { ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-55, 100); ctx.lineTo(55, -100);
  }
  ctx.stroke(); ctx.restore();
  ctx.fillStyle = style.foreground; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 42px Arial, sans-serif"; ctx.fillText(style.label, 256, 575);
}
