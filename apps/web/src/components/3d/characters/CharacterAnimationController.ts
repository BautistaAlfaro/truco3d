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
  leftUpperLeg: THREE.Object3D | null;
  rightUpperLeg: THREE.Object3D | null;
  leftLowerLeg: THREE.Object3D | null;
  rightLowerLeg: THREE.Object3D | null;
}

export interface AdditiveEmotePose {
  headPitch: number;
  headYaw: number;
  chestPitch: number;
  rightArmX: number;
  rightArmZ: number;
  rightForearmX: number;
}

export class CharacterAnimationController {
  private currentState: CharacterMotionState = CharacterMotionState.SIT_IDLE_HOLDING_CARDS;
  private stateStartTime: number = performance.now();
  private transientDuration: number = 0;
  private lastUpdateTime: number = 0;

  // Procedural Look-At Overrides (e.g. Card landing on table, Turn shift, Truco shout)
  private proceduralLookTarget: { yaw: number; pitch: number } | null = null;
  private proceduralLookExpiry: number = 0;

  public triggerState(state: CharacterMotionState, durationMs: number = 700): void {
    this.currentState = state;
    this.stateStartTime = performance.now();
    this.transientDuration = durationMs;
  }

  public hasActiveTransient(): boolean {
    return this.transientDuration > 0 && performance.now() - this.stateStartTime < this.transientDuration;
  }

  /**
   * Computes smooth additive bone offsets over an embedded Sitting AnimationClip
   * without overwriting Rigify base Euler orientations or the left-hand card grip.
   */
  public populateEmbeddedAdditivePose(pt: number, out: AdditiveEmotePose): boolean {
    out.headPitch = 0;
    out.headYaw = 0;
    out.chestPitch = 0;
    out.rightArmX = 0;
    out.rightArmZ = 0;
    out.rightForearmX = 0;

    if (this.transientDuration <= 0) return false;
    const elapsed = performance.now() - this.stateStartTime;
    if (elapsed < 0 || elapsed >= this.transientDuration) return false;

    const progress = elapsed / this.transientDuration;
    const env = Math.sin(progress * Math.PI);

    switch (this.currentState) {
      case CharacterMotionState.EMOTE_LAUGH:
        out.headPitch = (-0.14 - Math.abs(Math.sin(pt * 14)) * 0.12) * env;
        out.chestPitch = (0.14 + Math.sin(pt * 14) * 0.05) * env;
        out.rightArmX = 0.22 * env;
        out.rightForearmX = -0.32 * env;
        return true;

      case CharacterMotionState.EMOTE_TABLE_SLAM: {
        const tSlam = progress < 0.35 ? progress / 0.35 : Math.max(0, 1 - (progress - 0.35) / 0.65);
        out.chestPitch = -0.25 * tSlam;
        out.rightArmX = -0.42 * tSlam;
        out.rightForearmX = 0.26 * tSlam;
        return true;
      }

      case CharacterMotionState.EMOTE_IRONIC_APPLAUSE:
        out.headYaw = 0.12 * env;
        out.rightArmX = -0.35 * env;
        out.rightArmZ = Math.sin(pt * 16) * 0.16 * env;
        out.rightForearmX = -0.34 * env;
        return true;

      case CharacterMotionState.EMOTE_RAISE_GLASS:
        out.headPitch = -0.12 * env;
        out.rightArmX = -0.45 * env;
        out.rightArmZ = -0.14 * env;
        out.rightForearmX = -0.4 * env;
        return true;

      case CharacterMotionState.EMOTE_TIP_HAT:
        out.headPitch = 0.12 * env;
        out.headYaw = 0.1 * env;
        out.rightArmX = -0.42 * env;
        out.rightForearmX = -0.48 * env;
        return true;

      case CharacterMotionState.EMOTE_POINT_RIVAL:
        out.chestPitch = -0.18 * env;
        out.headPitch = -0.06 * env;
        out.rightArmX = -0.5 * env;
        out.rightArmZ = 0.12 * env;
        out.rightForearmX = 0.3 * env;
        return true;

      default:
        return false;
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
