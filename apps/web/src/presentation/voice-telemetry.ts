export type SpeechPitchBand = "LOW" | "MID" | "HIGH";

export interface PlayerVoiceSample {
  rms: number;
  pitchBand: SpeechPitchBand;
  expiresAt: number;
  synthetic: boolean;
}

const voiceSamples = new Map<string, PlayerVoiceSample>();

export function setPlayerVoiceSample(
  playerId: string,
  rms: number,
  pitchBand: SpeechPitchBand,
  durationMs = 240,
  synthetic = false
): void {
  if (!playerId) return;
  const existing = voiceSamples.get(playerId);
  const expiresAt = Date.now() + durationMs;
  const clampedRms = Math.max(0, Math.min(1, rms));
  if (existing) {
    existing.rms = clampedRms;
    existing.pitchBand = pitchBand;
    existing.expiresAt = expiresAt;
    existing.synthetic = synthetic;
  } else {
    voiceSamples.set(playerId, {
      rms: clampedRms,
      pitchBand,
      expiresAt,
      synthetic
    });
  }
}

export function triggerSyntheticSpeechBurst(
  playerId: string,
  emphasis: "LOW" | "MID" | "HIGH" = "MID",
  durationMs = 900
): void {
  setPlayerVoiceSample(playerId, emphasis === "LOW" ? 0.78 : 0.64, emphasis, durationMs, true);
}

/**
 * Zero-alloc read in useFrame: returns active speech RMS/pitch or null when silent.
 */
export function getActiveVoiceSample(
  playerId: string,
  nowMs: number
): PlayerVoiceSample | null {
  const sample = voiceSamples.get(playerId);
  if (!sample) return null;
  if (nowMs > sample.expiresAt) {
    sample.rms = 0;
    return null;
  }
  return sample;
}

export function clearVoiceTelemetry(playerId?: string): void {
  if (playerId) voiceSamples.delete(playerId);
  else voiceSamples.clear();
}
