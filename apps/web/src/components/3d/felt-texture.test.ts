import { afterEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { createWornFeltTextureSet } from "./felt-texture";

describe("createWornFeltTextureSet (LT-211)", () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalDocument) {
      globalThis.document = originalDocument;
    } else {
      delete (globalThis as { document?: Document }).document;
    }
  });

  it("generates albedo, normalMap, and roughnessMap PBR textures and disposes cleanly", () => {
    const fillRectCalls: number[] = [];
    const arcCalls: number[] = [];

    const mockCtx = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      createRadialGradient: vi.fn(() => ({
        addColorStop: vi.fn()
      })),
      fillRect: vi.fn((...args: number[]) => {
        fillRectCalls.push(args[2]);
      }),
      beginPath: vi.fn(),
      arc: vi.fn((_x: number, _y: number, r: number) => {
        arcCalls.push(r);
      }),
      stroke: vi.fn(),
      fill: vi.fn()
    };

    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx)
    };

    globalThis.document = {
      createElement: vi.fn((tag: string) => {
        if (tag === "canvas") return mockCanvas;
        return {};
      })
    } as unknown as Document;

    const set = createWornFeltTextureSet(128);
    expect(mockCanvas.width).toBe(128);
    expect(mockCanvas.height).toBe(128);
    expect(mockCtx.createRadialGradient).toHaveBeenCalledTimes(1);
    expect(fillRectCalls.length).toBeGreaterThan(100);
    expect(arcCalls.length).toBeGreaterThanOrEqual(5);

    expect(set.map).toBeInstanceOf(THREE.CanvasTexture);
    expect(set.normalMap).toBeInstanceOf(THREE.DataTexture);
    expect(set.roughnessMap).toBeInstanceOf(THREE.DataTexture);
    expect(set.map.colorSpace).toBe(THREE.SRGBColorSpace);

    const normData = set.normalMap.image.data as Uint8Array;
    const roughData = set.roughnessMap.image.data as Uint8Array;
    expect(normData.length).toBe(128 * 128 * 4);
    expect(roughData.length).toBe(128 * 128 * 4);
    // Roughness range stays between ~180..255 (matte worn baize)
    expect(roughData[0]).toBeGreaterThanOrEqual(180);

    const mapDispose = vi.spyOn(set.map, "dispose");
    const normDispose = vi.spyOn(set.normalMap, "dispose");
    const roughDispose = vi.spyOn(set.roughnessMap, "dispose");
    set.dispose();
    expect(mapDispose).toHaveBeenCalledTimes(1);
    expect(normDispose).toHaveBeenCalledTimes(1);
    expect(roughDispose).toHaveBeenCalledTimes(1);
  });
});
