import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyVoiceFrame, resolveRelativeSeat3DPos, SEAT_POSITIONS_3D } from "./VoiceChatManager";
import {
  clearVoiceTelemetry,
  getActiveVoiceSample,
  setPlayerVoiceSample,
  triggerSyntheticSpeechBurst
} from "./voice-telemetry";

describe("Voice burst DSP math & spatial seat mapping (LT-128 / LT-141 / LT-127)", () => {
  afterEach(() => {
    clearVoiceTelemetry();
    vi.restoreAllMocks();
  });

  it("computes low RMS for silence and clamps high amplitude wave", () => {
    const silent = new Uint8Array(256).fill(128);
    const quietFreq = new Uint8Array(128).fill(0);
    const silentRes = classifyVoiceFrame(silent, quietFreq, 48000);
    expect(silentRes.rms).toBe(0);

    const loud = new Uint8Array(256);
    for (let i = 0; i < loud.length; i++) {
      loud[i] = i % 2 === 0 ? 250 : 6;
    }
    const loudFreq = new Uint8Array(128).fill(0);
    // sampleRate=48000, binCount=128 -> 48000 / 256 = 187.5 Hz/bin -> bin 3 = 562.5 Hz (HIGH)
    loudFreq[3] = 220;
    const loudRes = classifyVoiceFrame(loud, loudFreq, 48000);
    expect(loudRes.rms).toBeGreaterThan(0.9);
    expect(loudRes.pitchBand).toBe("HIGH");

    const midFreq = new Uint8Array(128).fill(0);
    midFreq[1] = 200; // 187.5 Hz -> LOW (<190Hz)
    expect(classifyVoiceFrame(silent, midFreq, 48000).pitchBand).toBe("LOW");

    const upperMidFreq = new Uint8Array(128).fill(0);
    upperMidFreq[2] = 200; // 375 Hz -> MID (<380Hz)
    expect(classifyVoiceFrame(silent, upperMidFreq, 48000).pitchBand).toBe("MID");
  });

  it("resolves 3D spatial seat coordinates for 1V1 and 2V2 tables", () => {
    expect(resolveRelativeSeat3DPos(1, 1, "1V1")).toEqual(SEAT_POSITIONS_3D[0]);
    expect(resolveRelativeSeat3DPos(0, 1, "1V1")).toEqual(SEAT_POSITIONS_3D[2]);

    expect(resolveRelativeSeat3DPos(0, 3, "2V2")).toEqual(SEAT_POSITIONS_3D[1]);
    expect(resolveRelativeSeat3DPos(1, 3, "2V2")).toEqual(SEAT_POSITIONS_3D[2]);
    expect(resolveRelativeSeat3DPos(2, 3, "2V2")).toEqual(SEAT_POSITIONS_3D[3]);
    expect(resolveRelativeSeat3DPos(3, 3, "2V2")).toEqual(SEAT_POSITIONS_3D[0]);
  });

  it("tracks active voice & synthetic speech burst telemetry with clean expiration", () => {
    let fakeNow = 10_000;
    vi.spyOn(Date, "now").mockImplementation(() => fakeNow);

    setPlayerVoiceSample("p1", 0.55, "MID", 300);
    const active = getActiveVoiceSample("p1", 10_150);
    expect(active).not.toBeNull();
    expect(active?.rms).toBeCloseTo(0.55);

    expect(getActiveVoiceSample("p1", 10_350)).toBeNull();

    triggerSyntheticSpeechBurst("bot_1", "LOW", 800);
    const botSample = getActiveVoiceSample("bot_1", 10_500);
    expect(botSample?.synthetic).toBe(true);
    expect(botSample?.pitchBand).toBe("LOW");
    expect(botSample?.rms).toBeCloseTo(0.78);
  });
});
