import * as THREE from "three";
import { Card, Suit } from "@liars-truco/shared";

const textureCache = new Map<string, THREE.CanvasTexture>();
let backTextureCache: THREE.CanvasTexture | null = null;

const CARD_W = 512;
const CARD_H = 768;

const SUIT_META: Record<
  string,
  { label: string; primary: string; accent: string; dark: string }
> = {
  [Suit.ESPADA]: { label: "ESPADAS", primary: "#1e3a5f", accent: "#c59b4f", dark: "#0f172a" },
  [Suit.BASTO]: { label: "BASTOS", primary: "#2e5a31", accent: "#8b5a2b", dark: "#1b381d" },
  [Suit.ORO]: { label: "OROS", primary: "#c58b1f", accent: "#f5d061", dark: "#784c0a" },
  [Suit.COPA]: { label: "COPAS", primary: "#991b1b", accent: "#d4a64a", dark: "#5c1111" }
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSuitIcon(
  ctx: CanvasRenderingContext2D,
  suit: Suit | string,
  cx: number,
  cy: number,
  size: number
) {
  const meta = SUIT_META[suit] || SUIT_META[Suit.ESPADA];
  ctx.save();
  ctx.translate(cx, cy);

  if (suit === Suit.ESPADA) {
    // Crisp Spanish sword: steel blade + ornate gold crossguard & pommel
    ctx.fillStyle = meta.primary;
    ctx.strokeStyle = meta.dark;
    ctx.lineWidth = Math.max(1.5, size * 0.04);
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.56);
    ctx.lineTo(size * 0.11, -size * 0.34);
    ctx.lineTo(size * 0.085, size * 0.22);
    ctx.lineTo(-size * 0.085, size * 0.22);
    ctx.lineTo(-size * 0.11, -size * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Blade center ridge
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = Math.max(1, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.46);
    ctx.lineTo(0, size * 0.18);
    ctx.stroke();

    // Gold crossguard
    ctx.fillStyle = meta.accent;
    ctx.strokeStyle = meta.dark;
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    roundRectPath(ctx, -size * 0.28, size * 0.18, size * 0.56, size * 0.09, size * 0.04);
    ctx.fill();
    ctx.stroke();

    // Grip & pommel
    ctx.fillStyle = "#5c2e14";
    ctx.fillRect(-size * 0.055, size * 0.27, size * 0.11, size * 0.18);
    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.arc(0, size * 0.48, size * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (suit === Suit.BASTO) {
    // Argentine wooden club (basto) with green foliage sprouts
    ctx.save();
    ctx.rotate(-0.18);
    const grad = ctx.createLinearGradient(-size * 0.16, 0, size * 0.16, 0);
    grad.addColorStop(0, "#7c4a24");
    grad.addColorStop(0.5, "#a66b38");
    grad.addColorStop(1, "#5c3317");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#2b1608";
    ctx.lineWidth = Math.max(1.5, size * 0.04);

    ctx.beginPath();
    ctx.moveTo(-size * 0.08, size * 0.48);
    ctx.quadraticCurveTo(-size * 0.15, 0, -size * 0.19, -size * 0.42);
    ctx.quadraticCurveTo(0, -size * 0.58, size * 0.19, -size * 0.42);
    ctx.quadraticCurveTo(size * 0.15, 0, size * 0.08, size * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knots & green leaves
    ctx.fillStyle = meta.primary;
    for (const [lx, ly, lr] of [
      [-size * 0.15, -size * 0.12, -0.6],
      [size * 0.14, size * 0.08, 0.6],
      [-size * 0.12, size * 0.24, -0.5]
    ]) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lr);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.1, size * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (suit === Suit.ORO) {
    // Gleaming Spanish gold coin with Sol de Mayo core
    const grad = ctx.createRadialGradient(-size * 0.1, -size * 0.1, size * 0.05, 0, 0, size * 0.44);
    grad.addColorStop(0, "#fef08a");
    grad.addColorStop(0.55, meta.primary);
    grad.addColorStop(1, meta.dark);
    ctx.fillStyle = grad;
    ctx.strokeStyle = meta.dark;
    ctx.lineWidth = Math.max(1.5, size * 0.04);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner coin rim
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.31, 0, Math.PI * 2);
    ctx.stroke();

    // 8-point star crest
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      const rad = i % 2 === 0 ? size * 0.22 : size * 0.09;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // Ornate Spanish ruby-and-gold chalice (Copa)
    ctx.fillStyle = meta.accent;
    ctx.strokeStyle = meta.dark;
    ctx.lineWidth = Math.max(1.5, size * 0.04);

    // Cup bowl
    ctx.beginPath();
    ctx.moveTo(-size * 0.32, -size * 0.38);
    ctx.lineTo(size * 0.32, -size * 0.38);
    ctx.quadraticCurveTo(size * 0.28, size * 0.06, 0, size * 0.12);
    ctx.quadraticCurveTo(-size * 0.28, size * 0.06, -size * 0.32, -size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ruby wine inset
    ctx.fillStyle = meta.primary;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.34, size * 0.26, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem & flared foot
    ctx.fillStyle = meta.accent;
    ctx.fillRect(-size * 0.055, size * 0.11, size * 0.11, size * 0.24);
    ctx.strokeRect(-size * 0.055, size * 0.11, size * 0.11, size * 0.24);

    ctx.beginPath();
    ctx.moveTo(-size * 0.26, size * 0.44);
    ctx.quadraticCurveTo(0, size * 0.28, size * 0.26, size * 0.44);
    ctx.lineTo(size * 0.28, size * 0.49);
    ctx.lineTo(-size * 0.28, size * 0.49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function getPipLayout(value: number): Array<[number, number]> {
  switch (value) {
    case 1:
      return [[0, 0]];
    case 2:
      return [
        [0, -0.25],
        [0, 0.25]
      ];
    case 3:
      return [
        [0, -0.28],
        [0, 0],
        [0, 0.28]
      ];
    case 4:
      return [
        [-0.22, -0.25],
        [0.22, -0.25],
        [-0.22, 0.25],
        [0.22, 0.25]
      ];
    case 5:
      return [
        [-0.23, -0.27],
        [0.23, -0.27],
        [0, 0],
        [-0.23, 0.27],
        [0.23, 0.27]
      ];
    case 6:
      return [
        [-0.23, -0.28],
        [0.23, -0.28],
        [-0.23, 0],
        [0.23, 0],
        [-0.23, 0.28],
        [0.23, 0.28]
      ];
    case 7:
      return [
        [-0.24, -0.29],
        [0.24, -0.29],
        [-0.24, -0.05],
        [0.24, -0.05],
        [0, 0.08],
        [-0.24, 0.29],
        [0.24, 0.29]
      ];
    default:
      return [[0, 0]];
  }
}

function drawCardFrontCanvas(card: Card): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const meta = SUIT_META[card.suit] || SUIT_META[Suit.ESPADA];

  // Aged ivory parchment card face
  const bg = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, 40, CARD_W / 2, CARD_H / 2, CARD_H * 0.65);
  bg.addColorStop(0, "#fbf7ec");
  bg.addColorStop(1, "#ede1c5");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Outer charcoal hairline + inner aged-bronze double frame ("la pinta" gap at top/bottom for Spanish deck)
  ctx.strokeStyle = "#b8893c";
  ctx.lineWidth = 6;
  roundRectPath(ctx, 22, 22, CARD_W - 44, CARD_H - 44, 22);
  ctx.stroke();

  ctx.strokeStyle = "#452710";
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, 32, 32, CARD_W - 64, CARD_H - 64, 16);
  ctx.stroke();

  // Pinta notch breaks on top and bottom frame (authentic Spanish baraja detail)
  ctx.fillStyle = "#efe4cb";
  if (card.suit === Suit.COPA) {
    // 1 break for Copas
    ctx.fillRect(CARD_W / 2 - 22, 18, 44, 20);
    ctx.fillRect(CARD_W / 2 - 22, CARD_H - 38, 44, 20);
  } else if (card.suit === Suit.ESPADA) {
    // 2 breaks for Espadas
    ctx.fillRect(CARD_W / 2 - 48, 18, 28, 20);
    ctx.fillRect(CARD_W / 2 + 20, 18, 28, 20);
    ctx.fillRect(CARD_W / 2 - 48, CARD_H - 38, 28, 20);
    ctx.fillRect(CARD_W / 2 + 20, CARD_H - 38, 28, 20);
  } else if (card.suit === Suit.BASTO) {
    // 3 breaks for Bastos
    for (const bx of [-58, -12, 34]) {
      ctx.fillRect(CARD_W / 2 + bx, 18, 24, 20);
      ctx.fillRect(CARD_W / 2 + bx, CARD_H - 38, 24, 20);
    }
  }

  // Bold Corner Indices (Top-Left and Inverted Bottom-Right)
  const valStr = String(card.value);
  const drawCornerIndex = (flip: boolean) => {
    ctx.save();
    if (flip) {
      ctx.translate(CARD_W, CARD_H);
      ctx.rotate(Math.PI);
    }
    ctx.fillStyle = meta.dark;
    ctx.font = "900 66px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(valStr, 72, 46);
    drawSuitIcon(ctx, card.suit, 72, 140, 44);
    ctx.restore();
  };
  drawCornerIndex(false);
  drawCornerIndex(true);

  // Center Artwork: Ace crest, Pips (2-7), or Spanish Court Medallion (10, 11, 12)
  if (card.value === 1) {
    // Ornate Ace wreath + oversized suit emblem
    ctx.save();
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(CARD_W / 2, CARD_H / 2, 126, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawSuitIcon(ctx, card.suit, CARD_W / 2, CARD_H / 2, 235);
  } else if (card.value >= 10) {
    const courtTitles: Record<number, { title: string; symbol: string }> = {
      10: { title: "SOTA", symbol: "J" },
      11: { title: "CABALLO", symbol: "Q" },
      12: { title: "REY", symbol: "K" }
    };
    const court = courtTitles[card.value] || { title: String(card.value), symbol: String(card.value) };

    // Royal crest shield
    ctx.save();
    ctx.fillStyle = "#e7d7b4";
    ctx.strokeStyle = meta.primary;
    ctx.lineWidth = 7;
    roundRectPath(ctx, 118, 175, CARD_W - 236, CARD_H - 350, 26);
    ctx.fill();
    ctx.stroke();

    // Inner gold frame
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, 132, 189, CARD_W - 264, CARD_H - 378, 18);
    ctx.stroke();

    // Crown/ribbon banner
    ctx.fillStyle = meta.primary;
    ctx.fillRect(142, 212, CARD_W - 284, 54);
    ctx.fillStyle = "#fef3c7";
    ctx.font = "bold 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(court.title, CARD_W / 2, 240);

    // Center suit crest
    drawSuitIcon(ctx, card.suit, CARD_W / 2, CARD_H / 2 + 24, 178);

    // Bottom court rank watermark
    ctx.fillStyle = meta.dark;
    ctx.font = "900 40px Georgia, serif";
    ctx.fillText(court.symbol, CARD_W / 2, CARD_H - 224);
    ctx.restore();
  } else {
    const pips = getPipLayout(card.value);
    const pipSize = card.value <= 3 ? 132 : card.value <= 5 ? 108 : 94;
    for (const [nx, ny] of pips) {
      drawSuitIcon(ctx, card.suit, CARD_W / 2 + nx * 240, CARD_H / 2 + ny * 420, pipSize);
    }
  }

  return canvas;
}

function drawCardBackCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Crisp parchment card margin
  ctx.fillStyle = "#f4ebd6";
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Deep Argentine crimson inner field
  const grad = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, 30, CARD_W / 2, CARD_H / 2, CARD_H * 0.6);
  grad.addColorStop(0, "#7c191e");
  grad.addColorStop(1, "#4a0d11");
  ctx.fillStyle = grad;
  roundRectPath(ctx, 26, 26, CARD_W - 52, CARD_H - 52, 18);
  ctx.fill();

  // Ornate gold border
  ctx.strokeStyle = "#c99b4a";
  ctx.lineWidth = 5;
  roundRectPath(ctx, 38, 38, CARD_W - 76, CARD_H - 76, 12);
  ctx.stroke();

  // Diamond lattice filigree pattern
  ctx.save();
  roundRectPath(ctx, 44, 44, CARD_W - 88, CARD_H - 88, 10);
  ctx.clip();
  ctx.strokeStyle = "rgba(212, 168, 83, 0.28)";
  ctx.lineWidth = 2;
  const step = 42;
  for (let i = -CARD_H; i < CARD_W + CARD_H; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 44);
    ctx.lineTo(i + CARD_H, CARD_H - 44);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + CARD_H, 44);
    ctx.lineTo(i, CARD_H - 44);
    ctx.stroke();
  }
  ctx.restore();

  // Center Sol de Mayo / Pulpería crest medallion
  ctx.fillStyle = "#5c1115";
  ctx.strokeStyle = "#d4a853";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(CARD_W / 2, CARD_H / 2, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e6be6c";
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? 54 : 24;
    const px = CARD_W / 2 + Math.cos(ang) * rad;
    const py = CARD_H / 2 + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#4a0d11";
  ctx.beginPath();
  ctx.arc(CARD_W / 2, CARD_H / 2, 14, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

export function getCardFrontTexture(card: Card): THREE.CanvasTexture {
  const key = `${card.suit}_${card.value}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = drawCardFrontCanvas(card);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getCardBackTexture(): THREE.CanvasTexture {
  if (backTextureCache) return backTextureCache;

  const canvas = drawCardBackCanvas();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  backTextureCache = texture;
  return texture;
}
