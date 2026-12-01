import * as THREE from "three";
import { SignalType } from "@liars-truco/shared";

export enum CharacterMotionState {
  // 1. Posturas Base & Reposo
  SIT_IDLE_HOLDING_CARDS = "SIT_IDLE_HOLDING_CARDS",
  SIT_IDLE_TABLE_REST = "SIT_IDLE_TABLE_REST",
  THINKING_CHIN = "THINKING_CHIN",

  // 2. Mecánicas de Cartas
  PLAY_CARD_FORWARD = "PLAY_CARD_FORWARD",
  PLAY_CARD_SLAM = "PLAY_CARD_SLAM",
  DISCARD_FOLD = "DISCARD_FOLD",
  REORGANIZE_FAN = "REORGANIZE_FAN",

  // 3. Cantos de Truco & Desafíos
  CALL_TRUCO_CHALLENGE = "CALL_TRUCO_CHALLENGE",
  CALL_RETRUCO_INTENSE = "CALL_RETRUCO_INTENSE",
  CALL_ENVIDO_CASUAL = "CALL_ENVIDO_CASUAL",
  CALL_NO_QUIERO = "CALL_NO_QUIERO",

  // 4. Rastreo de Mirada (Gaze Matrix 3x3)
  LOOK_OWN_CARDS = "LOOK_OWN_CARDS",
  LOOK_PARTNER = "LOOK_PARTNER",
  LOOK_RIVAL_LEFT = "LOOK_RIVAL_LEFT",
  LOOK_RIVAL_RIGHT = "LOOK_RIVAL_RIGHT",
  LOOK_TABLE_CENTER = "LOOK_TABLE_CENTER",

  // 5. Señas Tradicionales del Truco
  SEÑA_EYEBROWS = "SEÑA_EYEBROWS",
  SEÑA_WINK = "SEÑA_WINK",
  SEÑA_MOUTH_SIDE = "SEÑA_MOUTH_SIDE",
  SEÑA_KISS_POUT = "SEÑA_KISS_POUT",

  // 6. Ruleta Rusa / Clímax
  RUSSIAN_ROULETTE_AIM = "RUSSIAN_ROULETTE_AIM",
  WATCHING_ROULETTE = "WATCHING_ROULETTE",
  ELIMINATED_SLUMP = "ELIMINATED_SLUMP",

  // 7. Resultados y Reacciones
  WIN_CELEBRATE = "WIN_CELEBRATE",
  LOSE_DISAPPOINT = "LOSE_DISAPPOINT",

  // 8. Gestos Públicos (LT-050)
  EMOTE_LAUGH = "EMOTE_LAUGH",
  EMOTE_TABLE_SLAM = "EMOTE_TABLE_SLAM",
  EMOTE_IRONIC_APPLAUSE = "EMOTE_IRONIC_APPLAUSE",
  EMOTE_RAISE_GLASS = "EMOTE_RAISE_GLASS",
  EMOTE_TIP_HAT = "EMOTE_TIP_HAT",
  EMOTE_POINT_RIVAL = "EMOTE_POINT_RIVAL"
}

export interface SkeletonRigRefs {
  head: THREE.Object3D | null;
  chest: THREE.Object3D | null;
  leftUpperArm: THREE.Object3D | null;
  rightUpperArm: THREE.Object3D | null;
  leftForearm: THREE.Object3D | null;
  rightForearm: THREE.Object3D | null;
  leftHand: THREE.Object3D | null;
  rightHand: THREE.Object3D | null;
  leftUpperLeg: THREE.Object3D | null;
  rightUpperLeg: THREE.Object3D | null;
  leftLowerLeg: THREE.Object3D | null;
  rightLowerLeg: THREE.Object3D | null;
}

export interface AdditiveEmotePose {
  headPitch: number;
  headYaw: number;
  chestPitch: number;
  leftArmX: number;
  leftForearmY: number;
  leftHandPitch: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
  rightHandPitch: number;
}

const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01(edge1 !== edge0 ? (x - edge0) / (edge1 - edge0) : 0);
  return t * t * (3 - 2 * t);
};

const smootherstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01(edge1 !== edge0 ? (x - edge0) / (edge1 - edge0) : 0);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export const createEmptyAdditivePose = (): AdditiveEmotePose => ({
  headPitch: 0,
  headYaw: 0,
  chestPitch: 0,
  leftArmX: 0,
  leftForearmY: 0,
  leftHandPitch: 0,
  rightArmX: 0,
  rightArmZ: 0,
  rightForearmX: 0,
  rightHandPitch: 0
});

const resetAdditivePose = (pose: AdditiveEmotePose): void => {
  pose.headPitch = 0;
  pose.headYaw = 0;
  pose.chestPitch = 0;
  pose.leftArmX = 0;
  pose.leftForearmY = 0;
  pose.leftHandPitch = 0;
  pose.rightArmX = 0;
  pose.rightArmZ = 0;
  pose.rightForearmX = 0;
  pose.rightHandPitch = 0;
};

const copyAdditivePose = (dst: AdditiveEmotePose, src: Readonly<AdditiveEmotePose>): void => {
  dst.headPitch = src.headPitch;
  dst.headYaw = src.headYaw;
  dst.chestPitch = src.chestPitch;
  dst.leftArmX = src.leftArmX;
  dst.leftForearmY = src.leftForearmY;
  dst.leftHandPitch = src.leftHandPitch;
  dst.rightArmX = src.rightArmX;
  dst.rightArmZ = src.rightArmZ;
  dst.rightForearmX = src.rightForearmX;
  dst.rightHandPitch = src.rightHandPitch;
};

const addScaledAdditivePose = (
  dst: AdditiveEmotePose,
  src: Readonly<AdditiveEmotePose>,
  scale: number
): void => {
  if (scale === 0) return;
  dst.headPitch += src.headPitch * scale;
  dst.headYaw += src.headYaw * scale;
  dst.chestPitch += src.chestPitch * scale;
  dst.leftArmX += src.leftArmX * scale;
  dst.leftForearmY += src.leftForearmY * scale;
  dst.leftHandPitch += src.leftHandPitch * scale;
  dst.rightArmX += src.rightArmX * scale;
  dst.rightArmZ += src.rightArmZ * scale;
  dst.rightForearmX += src.rightForearmX * scale;
  dst.rightHandPitch += src.rightHandPitch * scale;
};

/** Frame-rate independent exponential smoothing across all additive bone channels. */
export const dampAdditivePose = (
  current: AdditiveEmotePose,
  target: Readonly<AdditiveEmotePose>,
  scale: number,
  alpha: number
): void => {
  current.headPitch = THREE.MathUtils.lerp(current.headPitch, target.headPitch * scale, alpha);
  current.headYaw = THREE.MathUtils.lerp(current.headYaw, target.headYaw * scale, alpha);
  current.chestPitch = THREE.MathUtils.lerp(current.chestPitch, target.chestPitch * scale, alpha);
  current.leftArmX = THREE.MathUtils.lerp(current.leftArmX, target.leftArmX * scale, alpha);
  current.leftForearmY = THREE.MathUtils.lerp(current.leftForearmY, target.leftForearmY * scale, alpha);
  current.leftHandPitch = THREE.MathUtils.lerp(current.leftHandPitch, target.leftHandPitch * scale, alpha);
  current.rightArmX = THREE.MathUtils.lerp(current.rightArmX, target.rightArmX * scale, alpha);
  current.rightArmZ = THREE.MathUtils.lerp(current.rightArmZ, target.rightArmZ * scale, alpha);
  current.rightForearmX = THREE.MathUtils.lerp(current.rightForearmX, target.rightForearmX * scale, alpha);
  current.rightHandPitch = THREE.MathUtils.lerp(current.rightHandPitch, target.rightHandPitch * scale, alpha);
};

export const normalizeBoneName = (name: string): string =>
  name.toLowerCase().replace(/[._\-\s]/g, "");

/**
 * Shifts AnimationClip keyframe timestamps so the earliest keyframe starts at t=0.0s.
 * Blender exports starting at Frame 1 (t=0.0417s) otherwise repeat values identically during
 * [0, 0.0417s] on loop wrap, causing Three.js PropertyMixer to skip writing bone quaternions.
 */
export const normalizeClipStartZero = (clip: THREE.AnimationClip): THREE.AnimationClip => {
  let minStart = Infinity;
  for (let i = 0; i < clip.tracks.length; i++) {
    const times = clip.tracks[i].times;
    if (times && times.length > 0 && times[0] < minStart) {
      minStart = times[0];
    }
  }
  if (!Number.isFinite(minStart) || minStart <= 0.0001) {
    return clip;
  }

  const cloned = clip.clone();
  for (let i = 0; i < cloned.tracks.length; i++) {
    const times = cloned.tracks[i].times;
    for (let j = 0; j < times.length; j++) {
      times[j] = Math.max(0, times[j] - minStart);
    }
  }
  cloned.resetDuration();
  return cloned;
};

export interface OneShotSlotState {
  elapsed: number;
  duration: number;
  fadeInSec: number;
  fadeOutSec: number;
  aborting: boolean;
  abortElapsed: number;
  abortDuration: number;
  abortStartWeight: number;
  weight: number;
  done: boolean;
}

export interface OneShotStepResult {
  idleWeight: number;
  totalOneShotWeight: number;
}

/**
 * Advances active one-shot AnimationAction weight envelopes using smooth C2 ramps
 * and writes the complementary Sitting base weight into `out` so idleWeight + sum(slotWeights) === 1.0
 * on every single frame (zero allocations, mathematically preventing bind-pose pops).
 */
export const stepOneShotSlotEnvelopes = (
  slots: OneShotSlotState[],
  dt: number,
  out: OneShotStepResult
): OneShotStepResult => {
  let totalWeight = 0;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.done) {
      slot.weight = 0;
      continue;
    }

    if (slot.aborting) {
      slot.abortElapsed += dt;
      const k =
        slot.abortDuration > 0 ? smootherstep(0, 1, slot.abortElapsed / slot.abortDuration) : 1;
      slot.weight = Math.max(0, slot.abortStartWeight * (1 - k));
      if (slot.abortElapsed >= slot.abortDuration || slot.weight <= 0.0005) {
        slot.weight = 0;
        slot.done = true;
      }
    } else {
      const rem = Math.max(0, slot.duration - slot.elapsed);
      if (rem <= 0.0005) {
        slot.weight = 0;
        slot.done = true;
      } else {
        const fadeIn =
          slot.fadeInSec > 0 ? smootherstep(0, slot.fadeInSec, slot.elapsed) : 1;
        const fadeOut =
          slot.fadeOutSec > 0 ? smootherstep(0, slot.fadeOutSec, rem) : 1;
        slot.weight = clamp01(fadeIn * fadeOut);
      }
    }

    totalWeight += slot.weight;
  }

  if (totalWeight > 1) {
    const inv = 1 / totalWeight;
    for (let i = 0; i < slots.length; i++) {
      slots[i].weight *= inv;
    }
    totalWeight = 1;
  }

  out.idleWeight = Math.max(0, 1 - totalWeight);
  out.totalOneShotWeight = totalWeight;
  return out;
};

/** Smooth C2 attack -> sustain -> release envelope in [0, 1]. */
const bellEnvelope = (progress: number, attackEnd: number, releaseStart: number): number => {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < attackEnd) return smootherstep(0, attackEnd, progress);
  if (progress <= releaseStart) return 1;
  return 1 - smootherstep(releaseStart, 1, progress);
};

/** Wind-up bell peaking right before a strike/slam. */
const windupEnvelope = (progress: number, peakTime: number, endTime: number): number => {
  if (progress <= 0 || progress >= endTime) return 0;
  if (progress < peakTime) return smootherstep(0, peakTime, progress);
  return 1 - smootherstep(peakTime, endTime, progress);
};

/** Anticipation dip -> snappy strike -> damped follow-through settle. */
const strikeEnvelope = (progress: number, anticEnd: number, peakTime: number): number => {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < anticEnd) {
    return -0.22 * Math.sin((progress / anticEnd) * Math.PI);
  }
  if (progress < peakTime) {
    return smoothstep(anticEnd, peakTime, progress);
  }
  const tail = (progress - peakTime) / Math.max(0.001, 1 - peakTime);
  const decay = 1 - smootherstep(0, 1, tail);
  const rebound = -0.07 * Math.sin(tail * Math.PI * 2) * (1 - tail);
  return decay + rebound;
};

export class CharacterAnimationController {
  private currentState: CharacterMotionState = CharacterMotionState.SIT_IDLE_HOLDING_CARDS;
  private stateStartTime: number = performance.now();
  private transientDuration: number = 0;
  private lastUpdateTime: number = 0;

  // Snapshot buffers for C2 interruption cross-blending (zero per-frame heap allocations)
  private readonly lastTransientDelta: AdditiveEmotePose = createEmptyAdditivePose();
  private readonly blendFromDelta: AdditiveEmotePose = createEmptyAdditivePose();
  private readonly evalDeltaScratch: AdditiveEmotePose = createEmptyAdditivePose();
  private blendStartTime: number = 0;
  private blendDurationMs: number = 280;
  private lastTransientStrength: number = 0;
  private blendFromStrength: number = 0;

  // Procedural Look-At Overrides (e.g. Card landing on table, Turn shift, Truco shout)
  private proceduralLookTarget: { yaw: number; pitch: number } | null = null;
  private proceduralLookExpiry: number = 0;

  public triggerState(
    state: CharacterMotionState,
    durationMs: number = 700,
    now: number = performance.now()
  ): void {
    if (this.lastTransientStrength > 0.001) {
      copyAdditivePose(this.blendFromDelta, this.lastTransientDelta);
      this.blendFromStrength = this.lastTransientStrength;
      this.blendStartTime = now;
      this.blendDurationMs = 280;
    }
    this.currentState = state;
    this.stateStartTime = now;
    this.transientDuration = durationMs;
  }

  /**
   * Smoothly decays any active procedural transient pose back to baseline (used when an
   * embedded AnimationClip takes over so arm poses melt rather than teleporting on frame 0).
   */
  public fadeOutTransient(
    durationMs: number = 280,
    now: number = performance.now()
  ): void {
    if (this.hasActiveTransient(now) || this.lastTransientStrength > 0.001) {
      copyAdditivePose(this.blendFromDelta, this.lastTransientDelta);
      this.blendFromStrength = Math.max(this.blendFromStrength, this.lastTransientStrength);
      this.blendStartTime = now;
      this.blendDurationMs = Math.max(120, durationMs);
    }
    this.transientDuration = 0;
    this.currentState = CharacterMotionState.SIT_IDLE_HOLDING_CARDS;
  }

  public hasActiveTransient(now: number = performance.now()): boolean {
    return this.transientDuration > 0 && now - this.stateStartTime < this.transientDuration;
  }

  public getActiveMotionState(now: number = performance.now()): CharacterMotionState {
    if (this.transientDuration > 0 && now - this.stateStartTime < this.transientDuration) {
      return this.currentState;
    }
    return CharacterMotionState.SIT_IDLE_HOLDING_CARDS;
  }

  public getProceduralLookTarget(now: number, out: { yaw: number; pitch: number }): boolean {
    if (this.proceduralLookTarget && now < this.proceduralLookExpiry) {
      out.yaw = this.proceduralLookTarget.yaw;
      out.pitch = this.proceduralLookTarget.pitch;
      return true;
    }
    return false;
  }

  /**
   * Computes continuous living idle micro-motion plus smooth additive bone offsets
   * over an embedded Sitting AnimationClip (applied via quaternion multiply in GLBCharacterLoader).
   * Returns true when an active or cross-fading transient gameplay/emote pose is layered on top of idle.
   */
  public populateEmbeddedAdditivePose(
    pt: number,
    out: AdditiveEmotePose,
    cardCount: number = 3,
    now: number = performance.now()
  ): boolean {
    const elapsed = now - this.stateStartTime;
    const hasActive =
      this.transientDuration > 0 && elapsed >= 0 && elapsed < this.transientDuration;
    const progress = hasActive ? clamp01(elapsed / this.transientDuration) : 0;

    resetAdditivePose(this.evalDeltaScratch);
    const activeActivity = hasActive
      ? this.evaluateTransientDelta(this.currentState, progress, pt, this.evalDeltaScratch)
      : 0;

    const blendElapsed = now - this.blendStartTime;
    const carryFactor =
      this.blendFromStrength > 0.001 &&
      this.blendDurationMs > 0 &&
      blendElapsed >= 0 &&
      blendElapsed < this.blendDurationMs
        ? 1 - smootherstep(0, 1, blendElapsed / this.blendDurationMs)
        : 0;

    if (carryFactor === 0) {
      this.blendFromStrength = 0;
    } else {
      addScaledAdditivePose(this.evalDeltaScratch, this.blendFromDelta, carryFactor);
    }

    const combinedActivity = clamp01(
      Math.max(activeActivity, carryFactor * this.blendFromStrength)
    );
    copyAdditivePose(this.lastTransientDelta, this.evalDeltaScratch);
    this.lastTransientStrength = combinedActivity;

    // 1. Continuous living idle micro-motion (smoothly attenuated by transient activity — never binary)
    const idleScale = 1.0 - 0.65 * combinedActivity;
    const cardScale = cardCount > 0 ? 1.0 : 0.45;

    // Natural chest/head breathing phase-offset from Sitting clip to break loop predictability
    const breathPrimary = Math.sin(pt * 1.18);
    const breathSlow = Math.sin(pt * 0.43 + 1.2);
    const chestBreath = (breathPrimary * 0.018 + breathSlow * 0.009) * idleScale;
    const headBreathPitch = (-Math.sin(pt * 1.18 - 0.55) * 0.014 + Math.cos(pt * 0.67) * 0.011) * idleScale;
    const headIdleYaw = (Math.sin(pt * 0.51) * 0.026 + Math.sin(pt * 0.21 + 0.7) * 0.018) * idleScale;

    // Subtle left-hand card-peek / fan-tilt micro-sway
    const peekPhase = pt % 7.4;
    const subtlePeek = peekPhase < 1.6 ? bellEnvelope(peekPhase / 1.6, 0.3, 0.65) * cardScale : 0;
    const leftArmIdle = (Math.sin(pt * 0.86 + 0.6) * 0.016 + subtlePeek * 0.028) * idleScale * cardScale;
    const leftForearmIdle =
      (Math.sin(pt * 0.62 + 1.1) * 0.042 + Math.sin(pt * 1.38) * 0.014 - subtlePeek * 0.055) *
      idleScale *
      cardScale;
    const leftHandIdle = (Math.cos(pt * 0.78 + 0.4) * 0.030 - subtlePeek * 0.042) * idleScale * cardScale;

    // Subtle right-hand table restlessness & occasional soft double-tap cadence
    const tapCycle = pt % 5.6;
    const tapGate = tapCycle < 0.75 ? bellEnvelope(tapCycle / 0.75, 0.18, 0.78) : 0;
    const tableTap = tapGate * Math.sin(tapCycle * 17.0) * 0.055;
    const rightArmXIdle = (Math.sin(pt * 0.92 + 2.0) * 0.020 + tapGate * 0.018) * idleScale;
    const rightArmZIdle = Math.sin(pt * 0.56 + 0.8) * 0.020 * idleScale;
    const rightForearmIdle = (Math.sin(pt * 1.12 + 1.7) * 0.024 + tableTap * 0.35) * idleScale;
    const rightHandIdle = (Math.cos(pt * 1.24) * 0.024 + tableTap) * idleScale;

    out.chestPitch = chestBreath;
    out.headPitch = headBreathPitch + subtlePeek * 0.032 * idleScale;
    out.headYaw = headIdleYaw + subtlePeek * 0.024 * idleScale;
    out.leftArmX = leftArmIdle;
    out.leftForearmY = leftForearmIdle;
    out.leftHandPitch = leftHandIdle;
    out.rightArmX = rightArmXIdle;
    out.rightArmZ = rightArmZIdle;
    out.rightForearmX = rightForearmIdle;
    out.rightHandPitch = rightHandIdle;

    addScaledAdditivePose(out, this.lastTransientDelta, 1);
    return hasActive || carryFactor > 0.01;
  }

  private evaluateTransientDelta(
    state: CharacterMotionState,
    progress: number,
    pt: number,
    out: AdditiveEmotePose
  ): number {
    switch (state) {
      case CharacterMotionState.THINKING_CHIN: {
        const env = bellEnvelope(progress, 0.24, 0.72);
        const stroke = Math.sin(pt * 4.4) * 0.035 * env;
        out.chestPitch += 0.08 * env;
        out.headPitch += 0.10 * env;
        out.headYaw += (0.11 + Math.sin(pt * 2.1) * 0.025) * env;
        out.leftArmX += 0.055 * env;
        out.leftForearmY += -0.09 * env;
        out.leftHandPitch += -0.075 * env;
        out.rightArmX += 0.32 * env;
        out.rightArmZ += -0.24 * env;
        out.rightForearmX += 0.46 * env + stroke * 0.6;
        out.rightHandPitch += 0.12 * env + stroke;
        return env;
      }

      case CharacterMotionState.CALL_TRUCO_CHALLENGE: {
        const bell = bellEnvelope(progress, 0.18, 0.74);
        const wind = windupEnvelope(progress, 0.14, 0.30);
        const strike = strikeEnvelope(progress, 0.16, 0.38);
        out.chestPitch += 0.18 * strike;
        out.headPitch += -0.07 * strike;
        out.headYaw += Math.sin(progress * Math.PI * 2) * 0.045 * bell;
        out.leftArmX += -0.045 * bell;
        out.leftForearmY += 0.06 * bell;
        out.leftHandPitch += 0.04 * bell;
        out.rightArmX += 0.34 * strike;
        out.rightArmZ += -0.14 * strike;
        out.rightForearmX += 0.24 * wind - 0.14 * strike;
        out.rightHandPitch += 0.18 * wind - 0.16 * strike;
        return clamp01(Math.max(bell, Math.abs(strike), wind));
      }

      case CharacterMotionState.CALL_RETRUCO_INTENSE: {
        const bell = bellEnvelope(progress, 0.15, 0.76);
        const wind = windupEnvelope(progress, 0.12, 0.26);
        const strike = strikeEnvelope(progress, 0.14, 0.34);
        const tremor = Math.sin(pt * 18) * 0.014 * bell;
        out.chestPitch += 0.25 * strike;
        out.headPitch += -0.10 * strike;
        out.headYaw += -0.06 * strike + tremor;
        out.leftArmX += -0.065 * bell;
        out.leftForearmY += 0.085 * bell;
        out.leftHandPitch += 0.055 * bell;
        out.rightArmX += 0.44 * strike;
        out.rightArmZ += -0.18 * strike;
        out.rightForearmX += 0.30 * wind - 0.22 * strike;
        out.rightHandPitch += 0.24 * wind - 0.26 * strike;
        return clamp01(Math.max(bell, Math.abs(strike), wind));
      }

      case CharacterMotionState.CALL_ENVIDO_CASUAL: {
        const env = bellEnvelope(progress, 0.24, 0.72);
        out.chestPitch += -0.07 * env;
        out.headPitch += -0.05 * env;
        out.headYaw += 0.095 * env;
        out.leftArmX += 0.04 * env;
        out.leftForearmY += -0.06 * env;
        out.leftHandPitch += -0.04 * env;
        out.rightArmX += 0.22 * env;
        out.rightArmZ += 0.22 * env;
        out.rightForearmX += 0.18 * env;
        out.rightHandPitch += 0.22 * env;
        return env;
      }

      case CharacterMotionState.CALL_NO_QUIERO: {
        const env = bellEnvelope(progress, 0.18, 0.76);
        const wave = Math.sin(progress * Math.PI * 3.5) * env;
        out.chestPitch += -0.085 * env;
        out.headPitch += 0.05 * env;
        out.headYaw += Math.sin(progress * Math.PI * 4.0) * 0.23 * env;
        out.leftArmX += -0.05 * env;
        out.leftForearmY += 0.06 * env;
        out.leftHandPitch += 0.05 * env;
        out.rightArmX += 0.18 * env;
        out.rightArmZ += 0.16 * env + wave * 0.12;
        out.rightForearmX += 0.22 * env;
        out.rightHandPitch += 0.16 * env + Math.cos(progress * Math.PI * 4.0) * 0.14 * env;
        return env;
      }

      case CharacterMotionState.PLAY_CARD_FORWARD: {
        const bell = bellEnvelope(progress, 0.18, 0.72);
        const wind = windupEnvelope(progress, 0.18, 0.36);
        const strike = strikeEnvelope(progress, 0.20, 0.50);
        out.chestPitch += 0.14 * strike;
        out.headPitch += 0.14 * bell;
        out.leftArmX += 0.05 * wind - 0.03 * strike;
        out.leftForearmY += -0.08 * wind;
        out.leftHandPitch += -0.06 * wind;
        out.rightArmX += 0.38 * strike - 0.10 * wind;
        out.rightArmZ += -0.16 * strike;
        out.rightForearmX += 0.24 * wind - 0.18 * strike;
        out.rightHandPitch += 0.24 * wind - 0.28 * strike;
        return clamp01(Math.max(bell, Math.abs(strike), wind));
      }

      case CharacterMotionState.PLAY_CARD_SLAM: {
        const wind = windupEnvelope(progress, 0.22, 0.36);
        const slam = strikeEnvelope(progress, 0.26, 0.44);
        out.chestPitch += -0.08 * wind + 0.24 * slam;
        out.headPitch += -0.06 * wind + 0.18 * slam;
        out.leftArmX += 0.04 * wind - 0.06 * slam;
        out.leftForearmY += 0.05 * slam;
        out.leftHandPitch += 0.04 * slam;
        out.rightArmX += 0.48 * wind + 0.24 * slam;
        out.rightArmZ += -0.14 * slam;
        out.rightForearmX += 0.52 * wind - 0.34 * slam;
        out.rightHandPitch += 0.30 * wind - 0.36 * slam;
        return clamp01(Math.max(Math.abs(slam), wind));
      }

      case CharacterMotionState.REORGANIZE_FAN: {
        const env = bellEnvelope(progress, 0.20, 0.76);
        const fiddle = Math.sin(pt * 7.8) * env;
        out.chestPitch += 0.055 * env;
        out.headPitch += 0.16 * env;
        out.headYaw += 0.085 * env;
        out.leftArmX += 0.10 * env;
        out.leftForearmY += -0.12 * env + fiddle * 0.085;
        out.leftHandPitch += -0.10 * env + Math.cos(pt * 7.8) * 0.065 * env;
        out.rightArmX += 0.26 * env;
        out.rightArmZ += -0.30 * env;
        out.rightForearmX += 0.30 * env;
        out.rightHandPitch += Math.sin(pt * 9.2) * 0.12 * env;
        return env;
      }

      case CharacterMotionState.LOOK_OWN_CARDS: {
        const env = bellEnvelope(progress, 0.22, 0.74);
        out.chestPitch += 0.06 * env;
        out.headPitch += 0.21 * env;
        out.headYaw += 0.10 * env;
        out.leftArmX += 0.11 * env;
        out.leftForearmY += -0.18 * env;
        out.leftHandPitch += -0.14 * env;
        out.rightArmX += 0.06 * env;
        out.rightHandPitch += 0.05 * env;
        return env;
      }

      case CharacterMotionState.DISCARD_FOLD: {
        const env = bellEnvelope(progress, 0.20, 0.70);
        out.chestPitch += 0.12 * env;
        out.headPitch += 0.14 * env;
        out.leftArmX += -0.08 * env;
        out.leftForearmY += 0.12 * env;
        out.leftHandPitch += 0.10 * env;
        out.rightArmX += 0.28 * env;
        out.rightArmZ += -0.14 * env;
        out.rightForearmX += -0.18 * env;
        out.rightHandPitch += -0.18 * env;
        return env;
      }

      case CharacterMotionState.WIN_CELEBRATE: {
        const env = bellEnvelope(progress, 0.20, 0.74);
        out.chestPitch += -0.12 * env;
        out.headPitch += (-0.10 + Math.sin(pt * 6.5) * 0.08) * env;
        out.leftArmX += 0.06 * env;
        out.rightArmX += 0.42 * env;
        out.rightArmZ += 0.10 * env;
        out.rightForearmX += 0.44 * env;
        out.rightHandPitch += 0.16 * env;
        return env;
      }

      case CharacterMotionState.LOSE_DISAPPOINT: {
        const env = bellEnvelope(progress, 0.24, 0.74);
        out.chestPitch += 0.14 * env;
        out.headPitch += 0.18 * env;
        out.headYaw += Math.sin(pt * 4.2) * 0.14 * env;
        out.leftArmX += -0.07 * env;
        out.leftHandPitch += 0.08 * env;
        out.rightArmX += -0.08 * env;
        out.rightForearmX += -0.12 * env;
        out.rightHandPitch += -0.10 * env;
        return env;
      }

      case CharacterMotionState.EMOTE_LAUGH: {
        const env = bellEnvelope(progress, 0.18, 0.78);
        const chuckle = Math.sin(pt * 14.0);
        out.headPitch += (-0.15 - Math.abs(chuckle) * 0.11) * env;
        out.chestPitch += (-0.13 - chuckle * 0.05) * env;
        out.leftArmX += (0.04 + chuckle * 0.025) * env;
        out.leftForearmY += chuckle * 0.045 * env;
        out.leftHandPitch += -0.04 * env;
        out.rightArmX += (0.24 + chuckle * 0.06) * env;
        out.rightArmZ += 0.08 * env;
        out.rightForearmX += (0.30 + chuckle * 0.08) * env;
        out.rightHandPitch += 0.12 * env;
        return env;
      }

      case CharacterMotionState.EMOTE_TABLE_SLAM: {
        const wind = windupEnvelope(progress, 0.22, 0.36);
        const slam = strikeEnvelope(progress, 0.26, 0.42);
        out.chestPitch += -0.08 * wind + 0.25 * slam;
        out.headPitch += -0.05 * wind + 0.14 * slam;
        out.leftArmX += -0.06 * slam;
        out.leftHandPitch += 0.05 * slam;
        out.rightArmX += 0.46 * wind + 0.22 * slam;
        out.rightArmZ += -0.10 * slam;
        out.rightForearmX += 0.50 * wind - 0.34 * slam;
        out.rightHandPitch += 0.26 * wind - 0.34 * slam;
        return clamp01(Math.max(Math.abs(slam), wind));
      }

      case CharacterMotionState.EMOTE_IRONIC_APPLAUSE: {
        const env = bellEnvelope(progress, 0.18, 0.80);
        const clap = Math.sin(pt * 15.0) * env;
        out.chestPitch += -0.05 * env;
        out.headYaw += 0.12 * env;
        out.leftArmX += 0.07 * env;
        out.leftForearmY += clap * 0.06;
        out.leftHandPitch += -0.05 * env;
        out.rightArmX += 0.34 * env;
        out.rightArmZ += -0.28 * env + clap * 0.14;
        out.rightForearmX += 0.36 * env;
        out.rightHandPitch += clap * 0.16;
        return env;
      }

      case CharacterMotionState.EMOTE_RAISE_GLASS: {
        const env = bellEnvelope(progress, 0.22, 0.74);
        out.chestPitch += -0.08 * env;
        out.headPitch += -0.12 * env;
        out.headYaw += -0.05 * env;
        out.leftArmX += 0.03 * env;
        out.rightArmX += 0.46 * env;
        out.rightArmZ += 0.12 * env;
        out.rightForearmX += 0.42 * env;
        out.rightHandPitch += 0.18 * env;
        return env;
      }

      case CharacterMotionState.EMOTE_TIP_HAT: {
        const env = bellEnvelope(progress, 0.22, 0.74);
        out.headPitch += 0.12 * env;
        out.headYaw += 0.10 * env;
        out.leftArmX += -0.03 * env;
        out.rightArmX += 0.54 * env;
        out.rightArmZ += -0.10 * env;
        out.rightForearmX += 0.56 * env;
        out.rightHandPitch += -0.16 * env;
        return env;
      }

      case CharacterMotionState.EMOTE_POINT_RIVAL: {
        const env = bellEnvelope(progress, 0.18, 0.76);
        const jab = Math.sin(pt * 10.0) * 0.04 * env;
        out.chestPitch += 0.18 * env;
        out.headPitch += -0.06 * env;
        out.leftArmX += -0.04 * env;
        out.rightArmX += 0.46 * env + jab;
        out.rightArmZ += -0.14 * env;
        out.rightForearmX += -0.14 * env;
        out.rightHandPitch += -0.08 * env + jab * 1.4;
        return env;
      }

      case CharacterMotionState.RUSSIAN_ROULETTE_AIM: {
        const env = bellEnvelope(progress, 0.16, 0.85);
        const tremor = Math.sin(pt * 24.0) * 0.015 * env;
        out.chestPitch += -0.06 * env;
        out.headPitch += -0.10 * env + tremor;
        out.headYaw += 0.18 * env;
        out.rightArmX += 0.62 * env + tremor * 1.4;
        out.rightArmZ += -0.22 * env;
        out.rightForearmX += 0.72 * env;
        out.rightHandPitch += -0.24 * env;
        return env;
      }

      case CharacterMotionState.WATCHING_ROULETTE: {
        const env = bellEnvelope(progress, 0.15, 0.85);
        const wince = Math.sin(pt * 6.5) * 0.03 * env;
        out.chestPitch += -0.10 * env;
        out.headPitch += (-0.08 + wince) * env;
        out.headYaw += 0.12 * env;
        out.leftArmX += 0.24 * env;
        out.leftForearmY += -0.28 * env;
        out.leftHandPitch += -0.18 * env;
        out.rightArmX += 0.34 * env;
        out.rightForearmX += 0.42 * env;
        out.rightHandPitch += -0.20 * env;
        return env;
      }

      case CharacterMotionState.ELIMINATED_SLUMP: {
        const env = bellEnvelope(progress, 0.10, 0.92);
        out.chestPitch += 0.42 * env;
        out.headPitch += 0.36 * env;
        out.headYaw += 0.22 * env;
        out.leftArmX += -0.18 * env;
        out.rightArmX += -0.20 * env;
        return env;
      }

      default:
        return 0;
    }
  }

  public lookAtTarget(yaw: number, pitch: number, durationMs: number = 1200): void {
    this.proceduralLookTarget = { yaw, pitch };
    this.proceduralLookExpiry = performance.now() + durationMs;
  }

  public lookAtTable(durationMs: number = 1400): void {
    this.lookAtTarget(0, 0.32, durationMs);
  }

  public lookAtOpponent(yawOffset: number = 0, durationMs: number = 1400): void {
    this.lookAtTarget(yawOffset, -0.05, durationMs);
  }

  public update(
    time: number,
    rig: SkeletonRigRefs,
    look: { row: number; col: number } | null,
    activeSignal: SignalType | null,
    cardCount: number,
    options?: {
      skipLegKinematics?: boolean;
      skipArmKinematics?: boolean;
      phaseOffset?: number;
    }
  ): void {
    const frameDt =
      this.lastUpdateTime > 0
        ? Math.min(0.05, Math.max(0.001, time - this.lastUpdateTime))
        : 0.016;
    this.lastUpdateTime = time;
    const pt = time + (options?.phaseOffset ?? 0);
    const now = performance.now();
    const elapsedSinceTrigger = now - this.stateStartTime;
    const isTransient = this.transientDuration > 0 && elapsedSinceTrigger < this.transientDuration;

    // Fall back to baseline idle if transient motion completed
    let activeMotion = isTransient ? this.currentState : CharacterMotionState.SIT_IDLE_HOLDING_CARDS;

    // Handle Active Truco Signals
    if (activeSignal === SignalType.EYEBROWS) activeMotion = CharacterMotionState.SEÑA_EYEBROWS;
    if (activeSignal === SignalType.WINK) activeMotion = CharacterMotionState.SEÑA_WINK;
    if (activeSignal === SignalType.MOUTH_LEFT || activeSignal === SignalType.MOUTH_RIGHT)
      activeMotion = CharacterMotionState.SEÑA_MOUTH_SIDE;
    if (activeSignal === SignalType.KISS) activeMotion = CharacterMotionState.SEÑA_KISS_POUT;

    // 1. Natural Sitting Pose for Upper & Lower Legs
    if (!options?.skipLegKinematics) {
      if (rig.leftUpperLeg && rig.rightUpperLeg) {
        // Bend thighs forward 85 degrees
        rig.leftUpperLeg.rotation.x = THREE.MathUtils.lerp(rig.leftUpperLeg.rotation.x, -1.48, 0.1);
        rig.rightUpperLeg.rotation.x = THREE.MathUtils.lerp(rig.rightUpperLeg.rotation.x, -1.48, 0.1);
      }
      if (rig.leftLowerLeg && rig.rightLowerLeg) {
        // Bend knees down 85 degrees
        rig.leftLowerLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLowerLeg.rotation.x, 1.48, 0.1);
        rig.rightLowerLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLowerLeg.rotation.x, 1.48, 0.1);
      }
    }

    // 2. Procedural Gaze & Saccades Tracking on Head & Neck
    if (rig.head) {
      let targetYaw = 0;
      let targetPitch = 0;

      if (now < this.proceduralLookExpiry && this.proceduralLookTarget) {
        // Active procedural event glance (table card, rival chant, turn focus)
        targetYaw = this.proceduralLookTarget.yaw;
        targetPitch = this.proceduralLookTarget.pitch;
      } else if (look) {
        // Player manual look matrix
        targetYaw = (look.col - 1) * -0.35;
        targetPitch = (look.row - 1) * 0.25;
      } else {
        // Natural Living Idle Micro-Saccades (desynchronized per seat)
        const saccadeSlot = Math.floor(pt / 4.2);
        const saccadeHash = Math.sin(saccadeSlot * 123.45);
        if (Math.abs(saccadeHash) > 0.4) {
          targetYaw = Math.sign(saccadeHash) * 0.12;
          targetPitch = 0.18; // glance down at table
        } else {
          targetYaw = 0;
          targetPitch = 0.05;
        }
      }

      // Add breathing subtle micro-nod
      let yaw = targetYaw + Math.sin(pt * 0.7) * 0.015;
      let pitch = targetPitch + Math.cos(pt * 1.3) * 0.012;

      if (activeMotion === CharacterMotionState.THINKING_CHIN) {
        yaw += 0.14;
        pitch += 0.12;
      } else if (activeMotion === CharacterMotionState.CALL_NO_QUIERO) {
        yaw = Math.sin(pt * 12) * 0.25; // Shake head "no"
      } else if (activeMotion === CharacterMotionState.WIN_CELEBRATE) {
        pitch += Math.sin(pt * 6) * 0.14; // Proud nod
      } else if (activeMotion === CharacterMotionState.LOSE_DISAPPOINT) {
        yaw = Math.sin(pt * 4.5) * 0.16; // Disappointed slow shake
        pitch += 0.22; // Hanging head
      } else if (activeMotion === CharacterMotionState.EMOTE_LAUGH) {
        pitch -= 0.18 + Math.abs(Math.sin(pt * 14)) * 0.14;
      } else if (activeMotion === CharacterMotionState.EMOTE_TIP_HAT) {
        pitch += 0.14;
        yaw += 0.1;
      } else if (activeMotion === CharacterMotionState.EMOTE_POINT_RIVAL) {
        pitch -= 0.04;
      }

      rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, yaw, 0.14);
      rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, pitch, 0.14);
    }

    // 3. Chest Idle Breathing & Posture Lean
    if (rig.chest) {
      let chestLean = 0;
      if (activeMotion === CharacterMotionState.CALL_TRUCO_CHALLENGE) {
        chestLean = -0.35; // Aggressive forward lean
      } else if (activeMotion === CharacterMotionState.CALL_RETRUCO_INTENSE) {
        chestLean = -0.45;
      } else if (activeMotion === CharacterMotionState.THINKING_CHIN) {
        chestLean = -0.15;
      } else if (activeMotion === CharacterMotionState.WIN_CELEBRATE) {
        chestLean = 0.1; // Puffed chest
      } else if (activeMotion === CharacterMotionState.LOSE_DISAPPOINT) {
        chestLean = -0.2; // Slumped defeat
      } else if (activeMotion === CharacterMotionState.EMOTE_LAUGH) {
        chestLean = 0.16 + Math.sin(pt * 14) * 0.06;
      } else if (activeMotion === CharacterMotionState.EMOTE_TABLE_SLAM) {
        chestLean = -0.38;
      } else if (activeMotion === CharacterMotionState.EMOTE_POINT_RIVAL) {
        chestLean = -0.22;
      }

      rig.chest.rotation.x = THREE.MathUtils.lerp(
        rig.chest.rotation.x,
        chestLean + Math.sin(pt * 1.8) * 0.02,
        0.1
      );
    }

    // 4. Arms & Forearms Kinematics
    if (rig.leftUpperArm && rig.rightUpperArm && (!options?.skipArmKinematics || isTransient)) {
      let leftArmZ = 1.15;
      let leftArmY = 0.35;
      let leftArmX = 0.0;

      let rightArmZ = -1.15;
      let rightArmY = -0.35;
      let rightArmX = 0.0;

      let leftForearmY = 0.95;
      let rightForearmY = -0.95;

      switch (activeMotion) {
        case CharacterMotionState.PLAY_CARD_FORWARD: {
          const tReach = Math.sin((elapsedSinceTrigger / this.transientDuration) * Math.PI);
          rightArmZ = THREE.MathUtils.lerp(-1.15, -0.3, tReach);
          rightArmX = THREE.MathUtils.lerp(0.0, -0.75, tReach);
          rightForearmY = THREE.MathUtils.lerp(-0.95, -0.15, tReach);
          break;
        }

        case CharacterMotionState.PLAY_CARD_SLAM: {
          const progress = elapsedSinceTrigger / this.transientDuration;
          // Rise then slam down
          const tSlam = progress < 0.3 ? progress / 0.3 : Math.max(0, 1 - (progress - 0.3) / 0.7);
          rightArmZ = THREE.MathUtils.lerp(-1.15, 0.2, tSlam);
          rightArmX = THREE.MathUtils.lerp(0.0, -1.1, tSlam);
          rightForearmY = THREE.MathUtils.lerp(-0.95, 0.4, tSlam);
          break;
        }

        case CharacterMotionState.THINKING_CHIN: {
          // Bring right hand up to chin
          rightArmZ = -0.8;
          rightArmX = -0.6;
          rightArmY = -0.5;
          rightForearmY = -1.8;
          break;
        }

        case CharacterMotionState.CALL_TRUCO_CHALLENGE: {
          // Point or slam forward with right hand
          rightArmX = -0.6;
          rightArmZ = -0.5;
          rightForearmY = -0.3;
          break;
        }

        case CharacterMotionState.CALL_ENVIDO_CASUAL: {
          // Open right palm relaxed
          rightArmZ = -0.9;
          rightArmY = -0.6;
          rightForearmY = -0.5;
          break;
        }

        case CharacterMotionState.DISCARD_FOLD: {
          // Push both arms forward to center
          leftArmX = -0.5;
          rightArmX = -0.5;
          leftForearmY = 0.3;
          rightForearmY = -0.3;
          break;
        }

        case CharacterMotionState.WIN_CELEBRATE: {
          // Confident raised right arm
          rightArmX = -0.65;
          rightArmZ = -0.5;
          rightForearmY = -1.2;
          break;
        }

        case CharacterMotionState.LOSE_DISAPPOINT: {
          // Both arms slumped forward on table
          leftArmZ = 0.6;
          rightArmZ = -0.6;
          leftForearmY = 0.2;
          rightForearmY = -0.2;
          break;
        }

        case CharacterMotionState.SIT_IDLE_TABLE_REST: {
          leftArmZ = 0.8;
          rightArmZ = -0.8;
          leftForearmY = 0.4;
          rightForearmY = -0.4;
          break;
        }

        case CharacterMotionState.EMOTE_LAUGH: {
          rightArmX = -0.45 + Math.sin(pt * 12) * 0.15;
          rightArmZ = -0.8;
          rightForearmY = -1.3;
          break;
        }

        case CharacterMotionState.EMOTE_TABLE_SLAM: {
          const progress = Math.min(1, elapsedSinceTrigger / Math.max(1, this.transientDuration));
          const tSlam = progress < 0.35 ? progress / 0.35 : Math.max(0, 1 - (progress - 0.35) / 0.65);
          rightArmZ = THREE.MathUtils.lerp(-1.15, 0.15, tSlam);
          rightArmX = THREE.MathUtils.lerp(0.0, -1.05, tSlam);
          rightForearmY = THREE.MathUtils.lerp(-0.95, 0.3, tSlam);
          break;
        }

        case CharacterMotionState.EMOTE_IRONIC_APPLAUSE: {
          const clap = Math.sin(pt * 16) * 0.25;
          leftArmX = -0.65;
          rightArmX = -0.65;
          leftArmZ = 0.4 + clap;
          rightArmZ = -0.4 - clap;
          leftForearmY = 1.1;
          rightForearmY = -1.1;
          break;
        }

        case CharacterMotionState.EMOTE_RAISE_GLASS: {
          rightArmX = -0.95;
          rightArmZ = -0.45;
          rightArmY = -0.25;
          rightForearmY = -1.35;
          break;
        }

        case CharacterMotionState.EMOTE_TIP_HAT: {
          rightArmX = -1.1;
          rightArmZ = -0.75;
          rightForearmY = -1.75;
          break;
        }

        case CharacterMotionState.EMOTE_POINT_RIVAL: {
          rightArmX = -1.25;
          rightArmZ = -0.2;
          rightArmY = 0.05;
          rightForearmY = -0.1;
          break;
        }

        default: // SIT_IDLE_HOLDING_CARDS
          if (cardCount === 0) {
            // No cards: rest on table
            leftArmZ = 0.85;
            rightArmZ = -0.85;
            leftForearmY = 0.5;
            rightForearmY = -0.5;
          }
          break;
      }

      const armLerp = Math.min(1, frameDt * 7.5);
      rig.leftUpperArm.rotation.z = THREE.MathUtils.lerp(rig.leftUpperArm.rotation.z, leftArmZ, armLerp);
      rig.leftUpperArm.rotation.y = THREE.MathUtils.lerp(rig.leftUpperArm.rotation.y, leftArmY, armLerp);
      rig.leftUpperArm.rotation.x = THREE.MathUtils.lerp(rig.leftUpperArm.rotation.x, leftArmX, armLerp);

      rig.rightUpperArm.rotation.z = THREE.MathUtils.lerp(rig.rightUpperArm.rotation.z, rightArmZ, armLerp);
      rig.rightUpperArm.rotation.y = THREE.MathUtils.lerp(rig.rightUpperArm.rotation.y, rightArmY, armLerp);
      rig.rightUpperArm.rotation.x = THREE.MathUtils.lerp(rig.rightUpperArm.rotation.x, rightArmX, armLerp);

      if (rig.leftForearm) {
        rig.leftForearm.rotation.y = THREE.MathUtils.lerp(rig.leftForearm.rotation.y, leftForearmY, armLerp);
      }
      if (rig.rightForearm) {
        rig.rightForearm.rotation.y = THREE.MathUtils.lerp(rig.rightForearm.rotation.y, rightForearmY, armLerp);
      }
    }
  }
}
