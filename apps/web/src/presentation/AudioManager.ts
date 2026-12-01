"use client";

import { presentationBus } from "./presentation-bus";
import {
  classifyCardMemeSituation,
  MemeSituation,
  pickCasualMemeAudio
} from "./meme-audio-bank";

export type AudioBusType = "MASTER" | "MUSIC" | "AMBIENT" | "SFX" | "VOICE" | "UI";

export const ANDATE_FERNANDO_SAMPLES = [
  "01_tengo_una_banda_fer.mp3",
  "02_fer_andate_amigo.mp3",
  "03_fer_andate_hermano.mp3",
  "04_no_me_puedo_ir.mp3",
  "05_falta_envido_y_truco_full.mp3",
  "06_falta_envido_aislado.mp3",
  "07_truco_aislado.mp3",
  "08_andate_fernando_remate.mp3",
  "09_primero_juego_yo_flor.mp3",
  "10_mato_y_truco.mp3",
  "11_quiero_vale_cuatro.mp3",
  "12_ya_esta_ganamos.mp3"
];

export const MEME_AUDIO_FILES = ANDATE_FERNANDO_SAMPLES;


const AUDIO_STORAGE_KEY = "truco3d_audio_settings";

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

  private memeVolume: number = 0.38; // Default 0.38 as requested
  private currentMemeAudio: HTMLAudioElement | null = null;
  private isMemePlaying: boolean = false;
  private lastMemeTime: number = 0;
  private memeTimer: any = null;
  private isRandomMemeSchedulerRunning: boolean = false;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientInterval: any = null;
  private isAmbientRunning = false;
  private isSubscribed = false;
  private rouletteTensionActive = false;
  private rouletteHeartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private tinnitusOsc: OscillatorNode | null = null;
  private tinnitusGain: GainNode | null = null;
  private masterStreamDest: MediaStreamAudioDestinationNode | null = null;

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  private constructor() {
    this.loadPersistedVolumes();
    this.initBusBindings();
  }

  private loadPersistedVolumes(): void {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        (["MASTER", "MUSIC", "AMBIENT", "SFX", "VOICE", "UI"] as AudioBusType[]).forEach((bus) => {
          if (typeof parsed[bus] === "number") {
            this.volumes[bus] = Math.max(0, Math.min(1, parsed[bus]));
          }
        });
        if (typeof parsed.MEME === "number") {
          this.memeVolume = Math.max(0, Math.min(1, parsed.MEME));
        }
      }
    } catch (_) {}
  }

  private persistVolumes(): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEY,
        JSON.stringify({ ...this.volumes, MEME: this.memeVolume })
      );
    } catch (_) {}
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
    this.persistVolumes();
  }

  public getVolume(bus: AudioBusType): number {
    return this.volumes[bus];
  }

  public getAllVolumes(): Record<AudioBusType, number> {
    return { ...this.volumes };
  }

  public resetVolumes(): void {
    this.volumes = {
      MASTER: 0.85,
      MUSIC: 0.5,
      AMBIENT: 0.4,
      SFX: 0.8,
      VOICE: 0.9,
      UI: 0.6
    };
    (["MASTER", "MUSIC", "AMBIENT", "SFX", "VOICE", "UI"] as AudioBusType[]).forEach((bus) => {
      const gainNode = this.busGains[bus];
      if (gainNode && this.ctx) {
        gainNode.gain.setValueAtTime(this.volumes[bus], this.ctx.currentTime);
      }
    });
    this.memeVolume = 0.38;
    if (this.currentMemeAudio) {
      this.currentMemeAudio.volume = 0.38;
    }
    this.persistVolumes();
  }

  public setMemeVolume(volume: number): void {
    this.memeVolume = Math.max(0, Math.min(1, volume));
    if (this.currentMemeAudio) {
      this.currentMemeAudio.volume = this.memeVolume;
    }
    this.persistVolumes();
  }

  public getMemeVolume(): number {
    return this.memeVolume;
  }

  public playRandomMemeAudio(force = false): void {
    if (typeof window === "undefined") return;
    if (this.isMemePlaying && !force) return;

    const now = performance.now();
    // Cooldown check: don't play another meme if one played less than 7s ago unless forced
    if (!force && now - this.lastMemeTime < 7000) return;

    const randomIndex = Math.floor(Math.random() * MEME_AUDIO_FILES.length);
    const chosenFile = MEME_AUDIO_FILES[randomIndex];

    try {
      if (this.currentMemeAudio) {
        this.currentMemeAudio.pause();
        this.currentMemeAudio = null;
      }

      const audio = new Audio(`/sounds/andate_fernando/${chosenFile}`);
      // Default volume of 0.38 as requested by user
      audio.volume = Math.max(0, Math.min(1, this.memeVolume));

      this.isMemePlaying = true;
      this.lastMemeTime = now;
      this.currentMemeAudio = audio;

      audio.onended = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };

      audio.onerror = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };

      audio.play().catch(() => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      });
    } catch (_) {
      this.isMemePlaying = false;
      this.currentMemeAudio = null;
    }
  }

  public playFernandoFile(fileName: string, volumeScale = 1.0): void {
    if (typeof window === "undefined") return;
    try {
      if (this.currentMemeAudio) {
        this.currentMemeAudio.pause();
        this.currentMemeAudio = null;
      }
      const audio = new Audio(`/sounds/andate_fernando/${fileName}`);
      audio.volume = Math.max(0, Math.min(1, this.memeVolume * volumeScale));
      this.isMemePlaying = true;
      this.lastMemeTime = performance.now();
      this.currentMemeAudio = audio;
      audio.onended = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };
      audio.onerror = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };
      audio.play().catch(() => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      });
    } catch (_) {
      this.isMemePlaying = false;
      this.currentMemeAudio = null;
    }
  }

  private scheduleNextRandomMeme(): void {
    if (this.memeTimer) {
      clearTimeout(this.memeTimer);
      this.memeTimer = null;
    }

    if (!this.isRandomMemeSchedulerRunning) return;

    // Random interval between 20s and 55s (spontaneous comedic timing)
    const randomDelay = Math.floor(20000 + Math.random() * 35000);

    this.memeTimer = setTimeout(() => {
      if (!this.isRandomMemeSchedulerRunning) return;
      this.playRandomMemeAudio();
      this.scheduleNextRandomMeme();
    }, randomDelay);
  }

  public playSituationalMeme(situation: MemeSituation): void {
    if (typeof window === "undefined") return;
    if (this.isMemePlaying || this.memeVolume <= 0) return;
    const now = performance.now();
    const clipPath = pickCasualMemeAudio(situation, now, this.lastMemeTime);
    if (!clipPath) return;

    try {
      if (this.currentMemeAudio) {
        this.currentMemeAudio.pause();
        this.currentMemeAudio = null;
      }
      const audio = new Audio(clipPath);
      audio.volume = Math.max(0, Math.min(1, this.memeVolume));
      this.isMemePlaying = true;
      this.lastMemeTime = now;
      this.currentMemeAudio = audio;
      audio.onended = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };
      audio.onerror = () => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      };
      audio.play().catch(() => {
        this.isMemePlaying = false;
        this.currentMemeAudio = null;
      });
    } catch (_) {
      this.isMemePlaying = false;
      this.currentMemeAudio = null;
    }
  }

  public startRandomMemeScheduler(): void {
    // Casual situational triggers replace blind interval meme spam.
  }

  public stopRandomMemeScheduler(): void {
    this.isRandomMemeSchedulerRunning = false;
    if (this.memeTimer) {
      clearTimeout(this.memeTimer);
      this.memeTimer = null;
    }
    if (this.currentMemeAudio) {
      this.currentMemeAudio.pause();
      this.currentMemeAudio = null;
      this.isMemePlaying = false;
    }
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

  public playBulletLoad(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.008, now + 0.08);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playCylinderSpin(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1600 - i * 95, start);
      osc.frequency.exponentialRampToValueAtTime(620, start + 0.025);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.005, start + 0.028);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.03);
    }
  }

  public setRouletteTension(active: boolean): void {
    if (this.rouletteTensionActive === active) return;
    this.rouletteTensionActive = active;

    const ctx = this.initContext();
    const ambGain = this.busGains.AMBIENT;
    const sfxBus = this.busGains.SFX;

    if (active) {
      if (ctx && this.ambientFilter) {
        this.ambientFilter.frequency.setTargetAtTime(135, ctx.currentTime, 0.25);
      }
      if (ctx && ambGain) {
        ambGain.gain.setTargetAtTime(Math.max(0.04, this.volumes.AMBIENT * 0.18), ctx.currentTime, 0.25);
      }
      if (!this.rouletteHeartbeatTimer) {
        this.playHeartbeat();
        this.rouletteHeartbeatTimer = setInterval(() => this.playHeartbeat(), 640);
      }
      if (ctx && sfxBus && !this.tinnitusOsc) {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(3400, ctx.currentTime);
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.014, ctx.currentTime + 0.8);
          osc.connect(gain);
          gain.connect(sfxBus);
          osc.start();
          this.tinnitusOsc = osc;
          this.tinnitusGain = gain;
        } catch {
          // Ignore oscillator failures
        }
      }
      return;
    }

    if (ctx && this.ambientFilter) {
      this.ambientFilter.frequency.setTargetAtTime(380, ctx.currentTime, 0.35);
    }
    if (ctx && ambGain) {
      ambGain.gain.setTargetAtTime(this.volumes.AMBIENT, ctx.currentTime, 0.35);
    }
    if (this.rouletteHeartbeatTimer) {
      clearInterval(this.rouletteHeartbeatTimer);
      this.rouletteHeartbeatTimer = null;
    }
    if (this.tinnitusOsc) {
      try {
        this.tinnitusOsc.stop();
        this.tinnitusOsc.disconnect();
      } catch {}
      this.tinnitusOsc = null;
    }
    if (this.tinnitusGain) {
      try {
        this.tinnitusGain.disconnect();
      } catch {}
      this.tinnitusGain = null;
    }
  }

  public syncListenerOrientation(
    posX: number,
    posY: number,
    posZ: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
    upX: number,
    upY: number,
    upZ: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const listener = ctx.listener;
    const t = ctx.currentTime;
    if ("positionX" in listener && listener.positionX) {
      listener.positionX.setValueAtTime(posX, t);
      listener.positionY.setValueAtTime(posY, t);
      listener.positionZ.setValueAtTime(posZ, t);
      listener.forwardX.setValueAtTime(fwdX, t);
      listener.forwardY.setValueAtTime(fwdY, t);
      listener.forwardZ.setValueAtTime(fwdZ, t);
      listener.upX.setValueAtTime(upX, t);
      listener.upY.setValueAtTime(upY, t);
      listener.upZ.setValueAtTime(upZ, t);
    } else if (typeof (listener as any).setPosition === "function") {
      (listener as any).setPosition(posX, posY, posZ);
      (listener as any).setOrientation(fwdX, fwdY, fwdZ, upX, upY, upZ);
    }
  }

  public createSpatialVoiceNode(
    seatPosition: readonly [number, number, number]
  ): { input: GainNode; dispose: () => void } | null {
    const ctx = this.initContext();
    const voiceBus = this.busGains.VOICE;
    if (!ctx || !voiceBus) return null;

    const input = ctx.createGain();
    input.gain.setValueAtTime(1.0, ctx.currentTime);

    const panner = ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1.1;
    panner.maxDistance = 12;
    panner.rolloffFactor = 1.25;
    panner.positionX.setValueAtTime(seatPosition[0], ctx.currentTime);
    panner.positionY.setValueAtTime(seatPosition[1], ctx.currentTime);
    panner.positionZ.setValueAtTime(seatPosition[2], ctx.currentTime);

    input.connect(panner);
    panner.connect(voiceBus);

    return {
      input,
      dispose: () => {
        try {
          input.disconnect();
          panner.disconnect();
        } catch {}
      }
    };
  }

  public getMasterMediaStream(): MediaStream | null {
    const ctx = this.initContext();
    const masterGain = this.busGains.MASTER;
    if (!ctx || !masterGain || typeof ctx.createMediaStreamDestination !== "function") {
      return null;
    }
    if (!this.masterStreamDest) {
      this.masterStreamDest = ctx.createMediaStreamDestination();
      masterGain.connect(this.masterStreamDest);
    }
    return this.masterStreamDest.stream;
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

  public playDistantGlassClink(): void {
    const ctx = this.initContext();
    const bus = this.busGains.AMBIENT;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // High crystal resonance ping
    const freq = 2400 + Math.random() * 800;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.98, now + 0.35);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playWoodCreak(): void {
    const ctx = this.initContext();
    const bus = this.busGains.AMBIENT;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(95 + Math.random() * 25, now);
    osc.frequency.linearRampToValueAtTime(80 + Math.random() * 20, now + 0.28);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(140, now);
    filter.Q.setValueAtTime(4.0, now);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playDistantMurmur(): void {
    const ctx = this.initContext();
    const bus = this.busGains.AMBIENT;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    // Multi-formant quick mumble
    [260, 380, 520].forEach((freq, idx) => {
      if (!ctx || !bus) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq + (Math.random() * 30 - 15), now);
      osc.frequency.linearRampToValueAtTime(freq * 0.9, now + 0.4);

      gain.gain.setValueAtTime(0.02, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + idx * 0.05);
      osc.stop(now + 0.45);
    });
  }

  public playWhisperSwoosh(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(800, now);
    filter.Q.setValueAtTime(1.5, now);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playVictoryFanfare(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    // Ascending celebratory notes (G4, B4, D5, G5)
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      if (!ctx || !bus) return;
      const delay = idx * 0.14;
      const duration = idx === notes.length - 1 ? 0.9 : 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + delay);

      gain.gain.setValueAtTime(0.35, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);

      osc.connect(gain);
      gain.connect(bus);

      osc.start(now + delay);
      osc.stop(now + delay + duration);
    });
  }

  public playDefeatTone(): void {
    const ctx = this.initContext();
    const bus = this.busGains.SFX;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    // Descending somber notes
    const notes = [330.0, 293.66, 261.63, 220.0];
    notes.forEach((freq, idx) => {
      if (!ctx || !bus) return;
      const delay = idx * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, now + delay + 0.45);

      gain.gain.setValueAtTime(0.3, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.45);

      osc.connect(gain);
      gain.connect(bus);

      osc.start(now + delay);
      osc.stop(now + delay + 0.45);
    });
  }

  public playTimerTick(): void {
    const ctx = this.initContext();
    const bus = this.busGains.UI;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.03);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  // --- Ambient Background Tavern Generator (Filtered Pink Noise Loop + Living Tavern Micro-Events) ---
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
      this.ambientFilter = filter;
      this.isAmbientRunning = true;

      // Schedule periodic living pulpería micro-events
      this.ambientInterval = setInterval(() => {
        if (!this.isAmbientRunning) return;
        const dice = Math.random();
        if (dice < 0.4) {
          this.playDistantGlassClink();
        } else if (dice < 0.7) {
          this.playWoodCreak();
        } else if (dice < 0.9) {
          this.playDistantMurmur();
        }
      }, 5500);

      // Start periodic random meme scheduler
      this.startRandomMemeScheduler();
    } catch (err) {
      console.warn("[AudioManager] Ambient tavern sound could not be initialized:", err);
    }
  }

  public stopAmbientTavern(): void {
    this.setRouletteTension(false);
    this.stopRandomMemeScheduler();
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch (_) {}
      this.ambientSource = null;
    }
    if (this.ambientFilter) {
      try {
        this.ambientFilter.disconnect();
      } catch (_) {}
      this.ambientFilter = null;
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

    presentationBus.on("CARD_PLAYED", (data) => {
      this.playCardHit();
      const cardId = (data as { cardId?: string }).cardId;
      if (cardId) {
        const sit = classifyCardMemeSituation(cardId);
        if (sit) {
          setTimeout(() => this.playSituationalMeme(sit), 380);
        }
      }
    });

    presentationBus.on("TRICK_RESOLVED", () => {
      this.playTableKnock();
    });

    presentationBus.on("TRUCO_CALLED", () => {
      setTimeout(() => this.playSituationalMeme("TRUCO"), 420);
    });

    presentationBus.on("ENVIDO_CALLED", () => {
      setTimeout(() => this.playSituationalMeme("ENVIDO"), 420);
    });

    presentationBus.on("ROUND_OUTCOME", (data) => {
      if (data.winnerTeamId !== "TIE") {
        setTimeout(() => this.playSituationalMeme("ROUND_END"), 650);
      }
    });

    presentationBus.on("PUNISHMENT_TRIGGERED", (data) => {
      if (data.stage === "AIMING") {
        this.playBulletLoad();
        setTimeout(() => this.playCylinderSpin(), 280);
        this.setRouletteTension(true);
      } else if (data.stage === "TRIGGER_PULLED") {
        this.setRouletteTension(false);
        if (data.result === "ELIMINATED") this.playGunBlast();
        else this.playHammerClick();
        setTimeout(() => this.playSituationalMeme("ROULETTE"), 420);
      } else if (data.stage === "FINISHED") {
        this.setRouletteTension(false);
      }
    });


    presentationBus.on("SIGNAL_SENT", () => {
      this.playSignalSent();
    });

    presentationBus.on("TURN_CHANGED", (data) => {
      if (data.isLocalTurn) {
        this.playUiClick();
      }
    });

    presentationBus.on("MATCH_OUTCOME", () => {
      this.playVictoryFanfare();
      // 60% probability to trigger random meme on match outcome
      if (Math.random() < 0.6) {
        setTimeout(() => this.playRandomMemeAudio(), 1200);
      }
    });
  }
}

export const audioManager = AudioManager.getInstance();
