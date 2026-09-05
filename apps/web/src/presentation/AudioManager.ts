"use client";

import { presentationBus } from "./presentation-bus";

export type AudioBusType = "MASTER" | "MUSIC" | "AMBIENT" | "SFX" | "VOICE" | "UI";

export class AudioManager {
  private static instance: AudioManager | null = null;

  private ctx: AudioContext | null = null;
  private busGains: Record<AudioBusType, GainNode | null> = {
    MASTER: null,
    MUSIC: null,
    AMBIENT: null,
    SFX: null,
    VOICE: null,
    UI: null
  };

  private volumes: Record<AudioBusType, number> = {
    MASTER: 0.85,
    MUSIC: 0.5,
    AMBIENT: 0.4,
    SFX: 0.8,
    VOICE: 0.9,
    UI: 0.6
  };

  private ambientSource: AudioBufferSourceNode | null = null;
  private isAmbientRunning = false;
  private isSubscribed = false;

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  private constructor() {
    this.initBusBindings();
  }

  private initContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // Create Master Bus
        const masterGain = this.ctx.createGain();
        masterGain.gain.setValueAtTime(this.volumes.MASTER, this.ctx.currentTime);
        masterGain.connect(this.ctx.destination);
        this.busGains.MASTER = masterGain;

        // Create Sub Buses connecting into Master
        (["MUSIC", "AMBIENT", "SFX", "VOICE", "UI"] as AudioBusType[]).forEach((bus) => {
          if (!this.ctx) return;
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(this.volumes[bus], this.ctx.currentTime);
          gain.connect(masterGain);
          this.busGains[bus] = gain;
        });
      }
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public setVolume(bus: AudioBusType, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volumes[bus] = clamped;
    const gainNode = this.busGains[bus];
    if (gainNode && this.ctx) {
      gainNode.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  public getVolume(bus: AudioBusType): number {
    return this.volumes[bus];
  }

  // --- Procedural Web Audio Sound Synthesizers ---

  public playCardSlide(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.12);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCardHit(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.14);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playCardDeal(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const delay = i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(400 + i * 40, now + delay);
      osc.frequency.exponentialRampToValueAtTime(120, now + delay + 0.07);

      gain.gain.setValueAtTime(0.18, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.07);

      osc.connect(gain);
      gain.connect(bus);

      osc.start(now + delay);
      osc.stop(now + delay + 0.07);
    }
  }

  public playTableKnock(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.18);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playEnvidoStinger(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    // Spanish acoustic chord strum (triad in A major)
    const chord = [220, 277.18, 329.63, 440];
    chord.forEach((freq, idx) => {
      if (!ctx || !bus) return;
      const delay = idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.22, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.65);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + delay);
      osc.stop(now + delay + 0.65);
    });
  }

  public playTrucoStinger(level: "truco" | "retruco" | "vale_cuatro"): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const baseFreq = level === "vale_cuatro" ? 110 : level === "retruco" ? 140 : 180;
    const duration = level === "vale_cuatro" ? 0.75 : 0.45;

    // Ambient audio ducking on Vale Cuatro
    if (level === "vale_cuatro") {
      const ambientGain = this.busGains.AMBIENT;
      if (ambientGain) {
        ambientGain.gain.setValueAtTime(0.04, now);
        ambientGain.gain.linearRampToValueAtTime(this.volumes.AMBIENT, now + 1.5);
      }
      this.playHeartbeat();
      this.playTableKnock();
    } else if (level === "retruco") {
      this.playTableKnock();
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, now + duration);

    gain.gain.setValueAtTime(level === "vale_cuatro" ? 0.55 : 0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + duration);
  }

  public playSignalWheelOpen(): void {
    const ctx = this.initContext();
    const bus = this.busGains.UI;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.08);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playSignalSent(): void {
    const ctx = this.initContext();
    const bus = this.busGains.UI;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSignalReceived(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    [580, 880].forEach((freq, idx) => {
      if (!ctx || !bus) return;
      const delay = idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + delay + 0.18);

      gain.gain.setValueAtTime(0.18, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.18);

      osc.connect(gain);
      gain.connect(bus);

      osc.start(now + delay);
      osc.stop(now + delay + 0.18);
    });
  }

  public playHeartbeat(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    // Lub
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.frequency.setValueAtTime(65, now);
    osc1.frequency.exponentialRampToValueAtTime(35, now + 0.12);
    gain1.gain.setValueAtTime(0.4, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    osc1.connect(gain1);
    gain1.connect(bus);
    osc1.start(now);
    osc1.stop(now + 0.12);

    // Dub
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.frequency.setValueAtTime(75, now + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(35, now + 0.3);
    gain2.gain.setValueAtTime(0.35, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc2.connect(gain2);
    gain2.connect(bus);
    osc2.start(now + 0.16);
    osc2.stop(now + 0.3);
  }

  public playHammerClick(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playGunBlast(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + 0.6);

    gain.gain.setValueAtTime(0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playUiClick(): void {
    const ctx = this.initContext();
    const bus = this.busGains.UI;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.05);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playUiHover(): void {
    const ctx = this.initContext();
    const bus = this.busGains.UI;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.04);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  // --- Ambient Background Tavern Generator (Filtered Pink Noise Loop) ---
  public startAmbientTavern(): void {
    if (this.isAmbientRunning) return;
    const ctx = this.initContext();
    const bus = this.busGains.AMBIENT;
    if (!ctx || !bus) return;

    try {
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      // Generate brown/pink noise (warm muffled tavern room rumble)
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2) * 0.04;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(380, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(bus);
      whiteNoise.start();

      this.ambientSource = whiteNoise;
      this.isAmbientRunning = true;
    } catch (err) {
      console.warn("[AudioManager] Ambient tavern sound could not be initialized:", err);
    }
  }

  public stopAmbientTavern(): void {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch (_) {}
      this.ambientSource = null;
    }
    this.isAmbientRunning = false;
  }

  // --- Automatic Event Subscriptions via Presentation Bus ---
  private initBusBindings(): void {
    if (this.isSubscribed) return;
    this.isSubscribed = true;

    presentationBus.on("CARD_DEALT", () => {
      this.playCardDeal();
    });

    presentationBus.on("CARD_PLAYED", () => {
      this.playCardHit();
    });

    presentationBus.on("TRICK_RESOLVED", () => {
      this.playTableKnock();
    });

    presentationBus.on("TRUCO_CALLED", (data) => {
      this.playTrucoStinger(data.level);
    });

    presentationBus.on("ENVIDO_CALLED", () => {
      this.playEnvidoStinger();
    });

    presentationBus.on("PUNISHMENT_TRIGGERED", (data) => {
      if (data.stage === "AIMING" || data.stage === "TRIGGER_PULL") {
        this.playHeartbeat();
      } else if (data.stage === "BLANK") {
        this.playHammerClick();
      } else if (data.stage === "BOOM") {
        this.playGunBlast();
      }
    });
  }
}

export const audioManager = AudioManager.getInstance();
