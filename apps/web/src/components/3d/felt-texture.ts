import * as THREE from "three";

export interface FeltPbrSet {
  readonly map: THREE.CanvasTexture;
  readonly normalMap: THREE.DataTexture;
  readonly roughnessMap: THREE.DataTexture;
  dispose: () => void;
}

function pseudoNoise(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates worn dark-emerald pulpería baize maps (LT-211):
 * - Radial dark edge vignette toward the mahogany rim
 * - Subtle cup/glass rings and central card wear
 * - Crisp woven felt tangent-space normalMap and roughnessMap
 */
export function createWornFeltTextureSet(size = 512): FeltPbrSet {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;

    // Base radial green vignette (brighter emerald play center, deep dark forest rim)
    const radial = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.5);
    radial.addColorStop(0.0, "#19633f");
    radial.addColorStop(0.45, "#114d30");
    radial.addColorStop(0.82, "#0a331f");
    radial.addColorStop(1.0, "#062114");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);

    // Subtle brushed baize fiber speckles
    for (let i = 0; i < 4200; i++) {
      const fx = pseudoNoise(i, 1.3) * size;
      const fy = pseudoNoise(i, 2.7) * size;
      const bright = pseudoNoise(i, 4.1) > 0.5;
      ctx.fillStyle = bright ? "rgba(80, 170, 120, 0.045)" : "rgba(4, 16, 10, 0.06)";
      ctx.fillRect(fx, fy, 2, 1.5);
    }

    // Center card-wear sheen ring (R ~ 0.16..0.32 normalized)
    ctx.strokeStyle = "rgba(180, 210, 165, 0.045)";
    ctx.lineWidth = size * 0.06;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.18, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle glass/fernetero stains near outer rim sectors
    const stains: readonly [number, number, number, number][] = [
      [0.24, 0.72, 0.055, 0.13],
      [0.74, 0.27, 0.048, 0.11],
      [0.78, 0.73, 0.042, 0.09],
      [0.21, 0.29, 0.046, 0.10]
    ];
    for (const [ux, uy, rad, alpha] of stains) {
      const sx = ux * size;
      const sy = uy * size;
      const rPx = rad * size;
      ctx.fillStyle = `rgba(18, 12, 8, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(38, 22, 12, ${alpha})`;
      ctx.lineWidth = Math.max(1.5, size * 0.005);
      ctx.beginPath();
      ctx.arc(sx, sy, rPx, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  // Deterministic woven felt normalMap + roughnessMap (128x128 tiled)
  const mapDim = 128;
  const normBytes = new Uint8Array(mapDim * mapDim * 4);
  const roughBytes = new Uint8Array(mapDim * mapDim * 4);

  for (let y = 0; y < mapDim; y++) {
    for (let x = 0; x < mapDim; x++) {
      const idx = (y * mapDim + x) * 4;
      const weave = Math.sin(x * 1.15) * Math.cos(y * 1.15) * 0.35 + (pseudoNoise(x, y, 5) - 0.5) * 0.65;
      const nx = Math.max(-1, Math.min(1, weave * 0.38));
      const ny = Math.max(-1, Math.min(1, (pseudoNoise(x + 3, y, 9) - 0.5) * 0.38));
      normBytes[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normBytes[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normBytes[idx + 2] = 248;
      normBytes[idx + 3] = 255;

      const roughVal = Math.round((0.84 + pseudoNoise(x, y, 13) * 0.12) * 255);
      roughBytes[idx] = roughVal;
      roughBytes[idx + 1] = roughVal;
      roughBytes[idx + 2] = roughVal;
      roughBytes[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normBytes, mapDim, mapDim, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(8, 8);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughBytes, mapDim, mapDim, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);
  roughnessMap.needsUpdate = true;

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    }
  };
}
