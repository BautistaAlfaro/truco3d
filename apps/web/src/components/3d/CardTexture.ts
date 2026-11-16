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

export type PilotMemeMotif = "parrilla" | "mate";

export interface MemeCardSpec {
  readonly key: string;
  readonly suit: Suit;
  readonly value: Card["value"];
  readonly title: string;
  readonly caption: string;
  readonly motif: PilotMemeMotif;
  readonly legalVerified: true;
}

export const PILOT_MEME_CARDS: Record<string, MemeCardSpec> = {
  ESPADA_1: {
    key: "ESPADA_1",
    suit: Suit.ESPADA,
    value: 1,
    title: "EL REY DEL ASADO",
    caption: "No perdona ni el vacío",
    motif: "parrilla",
    legalVerified: true
  },
  ORO_7: {
    key: "ORO_7",
    suit: Suit.ORO,
    value: 7,
    title: "YERBA DE PRIMERA",
    caption: "Nunca se lava",
    motif: "mate",
    legalVerified: true
  }
};

/** Return the Baraja Meme specification when a card is part of the approved pilot deck. */
export function getPilotMemeCardSpec(card: Card): MemeCardSpec | null {
  const key = `${card.suit}_${card.value}`;
  return PILOT_MEME_CARDS[key] ?? null;
}

/** Whether the card currently uses an approved pilot meme plate illustration. */
export function isPilotMemeCard(card: Card): boolean {
  return getPilotMemeCardSpec(card) !== null;
}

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

function drawParrillaArtwork(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Glowing charcoal embers under iron grill bars
  const emberGrad = ctx.createRadialGradient(cx, cy + 78, 6, cx, cy + 78, 108);
  emberGrad.addColorStop(0, "rgba(250, 204, 21, 0.92)");
  emberGrad.addColorStop(0.42, "rgba(234, 88, 12, 0.72)");
  emberGrad.addColorStop(1, "rgba(127, 29, 29, 0)");
  ctx.fillStyle = emberGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 76, 110, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron parrilla grill grate bars
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 4;
  for (let gx = -84; gx <= 84; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(cx + gx, cy + 44);
    ctx.lineTo(cx + gx * 0.85, cy + 96);
    ctx.stroke();
  }
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 94, cy + 54);
  ctx.lineTo(cx + 94, cy + 54);
  ctx.stroke();

  // Gold heraldic wreath behind crossed gaucho utensils
  ctx.strokeStyle = "#d4a853";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy - 6, 98, 0, Math.PI * 2);
  ctx.stroke();

  // Crossed stainless facon & brass asador fork
  for (const angle of [-0.52, 0.52]) {
    ctx.save();
    ctx.translate(cx, cy - 6);
    ctx.rotate(angle);
    ctx.fillStyle = "#5c2e14";
    ctx.fillRect(-5, 34, 10, 42);
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    if (angle < 0) {
      // Facon blade
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.lineTo(9, -62);
      ctx.lineTo(7, 34);
      ctx.lineTo(-7, 34);
      ctx.lineTo(-9, -62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Two-prong asador fork
      ctx.fillRect(-4, -36, 8, 70);
      ctx.fillRect(-16, -42, 32, 8);
      ctx.fillRect(-16, -94, 6, 56);
      ctx.fillRect(10, -94, 6, 56);
    }
    ctx.restore();
  }

  // Primary ceremonial Ancho de Espadas emblem
  drawSuitIcon(ctx, Suit.ESPADA, cx, cy - 6, 178);

  // Sizzling sparks
  ctx.fillStyle = "#fde047";
  for (const [sx, sy, sr] of [
    [-68, -42, 3.5],
    [72, -32, 3],
    [-54, 48, 4],
    [60, 56, 3.5]
  ]) {
    ctx.beginPath();
    ctx.arc(cx + sx, cy + sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMateArtwork(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Subtle golden rays behind orbiting coins
  ctx.save();
  ctx.strokeStyle = "rgba(250, 204, 21, 0.25)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const rad = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * 34, cy - 8 + Math.sin(rad) * 34);
    ctx.lineTo(cx + Math.cos(rad) * 118, cy - 8 + Math.sin(rad) * 118);
    ctx.stroke();
  }
  ctx.restore();

  // Ring of 6 orbiting gold coins + 1 crowning coin = 7 Oros visually preserved
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    drawSuitIcon(
      ctx,
      Suit.ORO,
      cx + Math.cos(angle) * 86,
      cy - 6 + Math.sin(angle) * 86,
      46
    );
  }
  drawSuitIcon(ctx, Suit.ORO, cx, cy - 92, 52);

  // Gleaming silver bombilla emerging diagonally from mate
  ctx.save();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy + 8);
  ctx.lineTo(cx + 58, cy - 78);
  ctx.stroke();
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 10, cy + 6);
  ctx.lineTo(cx + 56, cy - 76);
  ctx.stroke();
  ctx.restore();

  // Rising warm steam curls
  ctx.strokeStyle = "rgba(254, 243, 199, 0.7)";
  ctx.lineWidth = 2.5;
  for (const offset of [-18, 2, 22]) {
    ctx.beginPath();
    ctx.moveTo(cx + offset, cy - 18);
    ctx.bezierCurveTo(cx + offset - 8, cy - 34, cx + offset + 10, cy - 48, cx + offset, cy - 64);
    ctx.stroke();
  }

  // Carved criollo calabaza mate gourd + yerba mound + gold virola rim
  ctx.fillStyle = "#5c2e14";
  ctx.strokeStyle = "#291709";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 36, 48, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gold virola collar
  ctx.fillStyle = "#d4a64a";
  ctx.strokeStyle = "#784c0a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 42, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fresh green yerba mate fill inside gourd
  ctx.fillStyle = "#3f6212";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPilotMemeCardArtwork(
  ctx: CanvasRenderingContext2D,
  card: Card,
  spec: MemeCardSpec
) {
  const meta = SUIT_META[card.suit] || SUIT_META[Suit.ESPADA];
  const plateX = 114;
  const plateY = 176;
  const plateW = CARD_W - 228;
  const plateH = CARD_H - 352;

  ctx.save();

  // Dramatic Pulperia Noir inner vignette frame (keeps all 4 corners crystal clear for indices)
  const plateGrad = ctx.createRadialGradient(
    CARD_W / 2,
    CARD_H / 2 - 10,
    24,
    CARD_W / 2,
    CARD_H / 2,
    210
  );
  if (spec.motif === "parrilla") {
    plateGrad.addColorStop(0, "#1e293b");
    plateGrad.addColorStop(1, "#0b1120");
  } else {
    plateGrad.addColorStop(0, "#451a03");
    plateGrad.addColorStop(1, "#1c1208");
  }
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 6;
  roundRectPath(ctx, plateX, plateY, plateW, plateH, 24);
  ctx.fill();
  ctx.stroke();

  // Inner brass hair-line trim
  ctx.strokeStyle = "#fef3c7";
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, plateX + 9, plateY + 9, plateW - 18, plateH - 18, 17);
  ctx.stroke();

  // Upper Archetype Ribbon Banner
  ctx.fillStyle = meta.primary;
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, plateX + 14, plateY + 16, plateW - 28, 48, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 22px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.title, CARD_W / 2, plateY + 41, plateW - 44);

  // Central custom artwork plate
  if (spec.motif === "parrilla") {
    drawParrillaArtwork(ctx, CARD_W / 2, CARD_H / 2 + 2);
  } else {
    drawMateArtwork(ctx, CARD_W / 2, CARD_H / 2 + 12);
  }

  // Lower Criollo Caption Scroll
  ctx.fillStyle = "#f5ead2";
  ctx.strokeStyle = "#784c0a";
  ctx.lineWidth = 2;
  roundRectPath(ctx, plateX + 18, plateY + plateH - 58, plateW - 36, 40, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#291709";
  ctx.font = "italic bold 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(spec.caption, CARD_W / 2, plateY + plateH - 38, plateW - 52);

  ctx.restore();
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

  // Center Artwork: Pilot Meme Illustration, Ace crest, Pips (2-7), or Spanish Court Medallion (10, 11, 12)
  const pilotSpec = getPilotMemeCardSpec(card);
  if (pilotSpec) {
    drawPilotMemeCardArtwork(ctx, card, pilotSpec);
  } else if (card.value === 1) {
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
