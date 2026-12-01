import { VoiceBurstEvent, VoicePitchBand } from "@liars-truco/shared";
import { socketClient } from "../network/socket-client";
import { useGameStore } from "../store/game-store";
import { audioManager } from "./AudioManager";
import { setPlayerVoiceSample } from "./voice-telemetry";

export const MAX_VOICE_BURST_MS = 4500;
export const VOICE_COOLDOWN_MS = 6000;

export const SEAT_POSITIONS_3D: Record<number, readonly [number, number, number]> = {
  0: [0, 0.50, 1.21],
  1: [-1.11, 0.50, 0],
  2: [0, 0.50, -1.21],
  3: [1.11, 0.50, 0]
};

export interface VoiceHudSnapshot {
  readonly isRecording: boolean;
  readonly cooldownUntil: number;
  readonly burstStartedAt: number;
  readonly rms: number;
  readonly pitchBand: VoicePitchBand;
  readonly error: string | null;
}

export function classifyVoiceFrame(
  timeDomain: Uint8Array,
  freqDomain: Uint8Array,
  sampleRate = 48000
): { rms: number; pitchBand: VoicePitchBand } {
  let sumSq = 0;
  for (let i = 0; i < timeDomain.length; i++) {
    const centered = (timeDomain[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.min(1, Math.sqrt(sumSq / Math.max(1, timeDomain.length)) * 2.6);

  let peakBin = 1;
  let peakVal = -1;
  const maxBin = Math.min(freqDomain.length - 1, Math.floor((1200 * freqDomain.length * 2) / sampleRate));
  for (let i = 1; i <= maxBin; i++) {
    if (freqDomain[i] > peakVal) {
      peakVal = freqDomain[i];
      peakBin = i;
    }
  }
  const peakHz = (peakBin * sampleRate) / Math.max(2, freqDomain.length * 2);
  const pitchBand: VoicePitchBand = peakHz < 190 ? "LOW" : peakHz < 380 ? "MID" : "HIGH";

  return { rms, pitchBand };
}

export function resolveRelativeSeat3DPos(
  senderSeat: number,
  localSeat: number,
  mode: "1V1" | "2V2" | undefined
): readonly [number, number, number] {
  if (mode === "1V1") {
    return senderSeat === localSeat ? SEAT_POSITIONS_3D[0] : SEAT_POSITIONS_3D[2];
  }
  const rel = ((senderSeat - localSeat) % 4 + 4) % 4;
  return SEAT_POSITIONS_3D[rel] ?? SEAT_POSITIONS_3D[2];
}

class VoiceChatManager {
  private mediaStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private micCtx: AudioContext | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private timeBuf: Uint8Array<ArrayBuffer> | null = null;
  private freqBuf: Uint8Array<ArrayBuffer> | null = null;
  private sampleTimer: ReturnType<typeof setInterval> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;

  private activeBurstId: string | null = null;
  private seq = 0;
  private listeners = new Set<(snap: VoiceHudSnapshot) => void>();

  private snapshot: VoiceHudSnapshot = {
    isRecording: false,
    cooldownUntil: 0,
    burstStartedAt: 0,
    rms: 0,
    pitchBand: "MID",
    error: null
  };

  public subscribe(fn: (snap: VoiceHudSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.snapshot);
    return () => this.listeners.delete(fn);
  }

  private emitSnapshot(patch: Partial<VoiceHudSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const fn of this.listeners) fn(this.snapshot);
  }

  public async startBurst(): Promise<void> {
    if (this.snapshot.isRecording) return;
    if (Date.now() < this.snapshot.cooldownUntil) {
      this.emitSnapshot({ error: "Esperá unos segundos antes de volver a hablar." });
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.emitSnapshot({ error: "Tu navegador no permite capturar micrófono." });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.micCtx = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      this.analyser = analyser;

      this.timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      this.freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      const burstId = `vb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      this.activeBurstId = burstId;
      this.seq = 0;

      if (typeof MediaRecorder !== "undefined") {
        try {
          const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 16000 });
          recorder.ondataavailable = async (ev) => {
            if (!ev.data || ev.data.size === 0 || this.activeBurstId !== burstId) return;
            const buf = await ev.data.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let bin = "";
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            const base64 = btoa(bin);
            if (base64.length <= 9800) {
              this.seq += 1;
              socketClient.sendVoiceBurstChunk({
                burstId,
                seq: this.seq,
                rms: this.snapshot.rms,
                pitchBand: this.snapshot.pitchBand,
                audioBase64: base64,
                mimeType: ev.data.type || "audio/webm"
              });
            }
          };
          recorder.start(350);
          this.mediaRecorder = recorder;
        } catch {
          // Telemetry-only fallback if MediaRecorder fails
        }
      }

      this.emitSnapshot({
        isRecording: true,
        burstStartedAt: Date.now(),
        error: null
      });

      this.sampleTimer = setInterval(() => {
        if (!this.analyser || !this.timeBuf || !this.freqBuf || !this.micCtx || !this.activeBurstId) return;
        this.analyser.getByteTimeDomainData(this.timeBuf);
        this.analyser.getByteFrequencyData(this.freqBuf);
        const { rms, pitchBand } = classifyVoiceFrame(
          this.timeBuf,
          this.freqBuf,
          this.micCtx.sampleRate
        );
        const localPlayerId = useGameStore.getState().playerId;
        if (localPlayerId) {
          setPlayerVoiceSample(localPlayerId, rms, pitchBand, 220);
        }
        this.emitSnapshot({ rms, pitchBand });
        if (!this.mediaRecorder || this.mediaRecorder.state !== "recording") {
          this.seq += 1;
          socketClient.sendVoiceBurstChunk({
            burstId: this.activeBurstId,
            seq: this.seq,
            rms,
            pitchBand
          });
        }
      }, 140);

      this.stopTimer = setTimeout(() => {
        this.stopBurst();
      }, MAX_VOICE_BURST_MS);
    } catch {
      this.emitSnapshot({ error: "No se pudo habilitar el micrófono." });
    }
  }

  public stopBurst(): void {
    const burstId = this.activeBurstId;
    if (!this.snapshot.isRecording && !burstId) return;

    if (this.sampleTimer) {
      clearInterval(this.sampleTimer);
      this.sampleTimer = null;
    }
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.mediaRecorder) {
      try {
        if (this.mediaRecorder.state !== "inactive") this.mediaRecorder.stop();
      } catch {}
      this.mediaRecorder = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.micCtx) {
      void this.micCtx.close().catch(() => {});
      this.micCtx = null;
    }
    this.analyser = null;

    if (burstId) {
      this.seq += 1;
      socketClient.sendVoiceBurstChunk({
        burstId,
        seq: this.seq,
        rms: 0,
        pitchBand: this.snapshot.pitchBand,
        isFinal: true
      });
    }
    this.activeBurstId = null;

    this.emitSnapshot({
      isRecording: false,
      rms: 0,
      cooldownUntil: Date.now() + VOICE_COOLDOWN_MS
    });
  }

  public receiveRemoteBurst(event: VoiceBurstEvent): void {
    const store = useGameStore.getState();
    if (store.voiceMuted) return;

    setPlayerVoiceSample(event.senderPlayerId, event.rms, event.pitchBand, 340);

    if (!event.audioBase64 || typeof window === "undefined") return;
    try {
      const bin = atob(event.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: event.mimeType || "audio/webm" });
      const url = URL.createObjectURL(blob);
      const el = new Audio(url);
      const localSeat = store.seat ?? 0;
      const mode = store.gameState?.config?.mode;
      const pos3d = resolveRelativeSeat3DPos(event.senderSeat, localSeat, mode);
      const spatial = audioManager.createSpatialVoiceNode(pos3d);
      const ctx = (spatial?.input.context as AudioContext | undefined) ?? null;

      if (spatial && ctx && typeof ctx.createMediaElementSource === "function") {
        const src = ctx.createMediaElementSource(el);
        src.connect(spatial.input);
        el.onended = () => {
          src.disconnect();
          spatial.dispose();
          URL.revokeObjectURL(url);
        };
      } else {
        el.onended = () => URL.revokeObjectURL(url);
      }
      void el.play().catch(() => {
        spatial?.dispose();
        URL.revokeObjectURL(url);
      });
    } catch {
      // Ignore malformed audio chunk
    }
  }
}

export const voiceChatManager = new VoiceChatManager();
