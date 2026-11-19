"use client";

import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { createPortal, useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { PublicEmoteType, SignalType, Suit } from "@liars-truco/shared";
import { Card3D } from "../Card3D";
import { CharacterType, HumanoidCharacter } from "./HumanoidCharacter";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

import {
  AdditiveEmotePose,
  CharacterAnimationController,
  CharacterMotionState,
  SkeletonRigRefs
} from "./CharacterAnimationController";
import { presentationBus } from "../../../presentation/presentation-bus";
import { useGameStore } from "../../../store/game-store";
import { CHARACTER_REGISTRY } from "../../../config/character-registry";
import { getHandCardAnchor } from "./hand-card-anchor";

useGLTF.preload("/models/el_zorro_v4.glb");

const ZORRO_HELD_CARDS_POSITION: [number, number, number] = [0.10, 0.76, 0.075];
const ZORRO_HELD_CARDS_ROTATION: [number, number, number] = [-0.14, -0.22, 0.08];

// Direct hand.L local-space pinch anchor for Don Renzo V4 (exact export specs from el_zorro_v4.glb,
// phase-offset invariant across all seats; 1/0.83 scale preserves real-world Card3D dimensions)
const ZORRO_V4_HAND_PINCH_POSITION: [number, number, number] = [0.0293, 0.1202, -0.0351];
const ZORRO_V4_HAND_PINCH_ROTATION: [number, number, number] = [0, 0, -0.7634];
const ZORRO_V4_HAND_PINCH_SCALE: [number, number, number] = [1 / 0.83, 1 / 0.83, 1 / 0.83];
const ZORRO_V4_FALLBACK_CARDS_POSITION: [number, number, number] = [0.0322, 0.9198, 0.343];
const ZORRO_V4_FALLBACK_CARDS_ROTATION: [number, number, number] = [0.3443, 0.2862, 0];

// Pre-allocated scratch math objects (zero per-frame heap allocations inside useFrame)
const _deltaEuler = new THREE.Euler(0, 0, 0, "XYZ");
const _deltaQuat = new THREE.Quaternion();
const _lookScratch = { yaw: 0, pitch: 0 };

const normalizeBoneName = (name: string): string =>
  name.toLowerCase().replace(/[._\-\s]/g, "");

/**
 * Applies a local-space Euler delta to a bone via quaternion multiplication so it never
 * fights or gets clobbered by Three.js AnimationMixer's quaternion tracks.
 * For bones not keyed in the active clip, restores the rest quaternion first to prevent drift.
 */
const applyAdditiveBoneRotation = (
  bone: THREE.Object3D | null,
  dx: number,
  dy: number,
  dz: number,
  animatedBones: Set<string>,
  restQuats: Map<THREE.Object3D, THREE.Quaternion>
): void => {
  if (!bone) return;
  if (!animatedBones.has(bone.name)) {
    const rest = restQuats.get(bone);
    if (rest) bone.quaternion.copy(rest);
  }
  if (dx === 0 && dy === 0 && dz === 0) return;
  _deltaEuler.set(dx, dy, dz, "XYZ");
  _deltaQuat.setFromEuler(_deltaEuler);
  bone.quaternion.multiply(_deltaQuat);
};

interface GLBCharacterLoaderProps {
  character: CharacterType;
  displayName: string;
  isCurrentTurn: boolean;
  activeSignal: SignalType | null;
  look: { row: number; col: number } | null;
  cardCount: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  modelUrl?: string;
  playerId?: string;
  seat?: number;
  teamId?: string;
}

interface ExtraRigRefs {
  earL: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  tailTip: THREE.Object3D | null;
}

const GLBMeshRenderer: React.FC<{
  modelUrl: string;
  look: { row: number; col: number } | null;
  cardCount: number;
  isCurrentTurn: boolean;
  activeSignal: SignalType | null;
  position: [number, number, number];
  rotation: [number, number, number];
  playerId?: string;
  seat?: number;
  teamId?: string;
}> = ({
  modelUrl,
  look,
  cardCount,
  isCurrentTurn,
  activeSignal,
  position,
  rotation,
  playerId,
  seat = 0,
  teamId
}) => {
  const { scene, animations } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const handCardGroupRef = useRef<THREE.Group>(null);
  const robotScale = useGameStore((s) => s.robotScale) || 0.85;
  const phaseOffset = seat * 1.73;

  const rigRefs = useRef<SkeletonRigRefs>({
    head: null,
    chest: null,
    leftUpperArm: null,
    rightUpperArm: null,
    leftForearm: null,
    rightForearm: null,
    leftHand: null,
    rightHand: null,
    leftUpperLeg: null,
    rightUpperLeg: null,
    leftLowerLeg: null,
    rightLowerLeg: null
  });
  const extraRigRefs = useRef<ExtraRigRefs>({
    earL: null,
    earR: null,
    tailTip: null
  });
  const restQuatsRef = useRef<Map<THREE.Object3D, THREE.Quaternion>>(new Map());
  const animatedIdleBonesRef = useRef<Set<string>>(new Set());
  const morphMeshesRef = useRef<THREE.Mesh[]>([]);
  const activeOneShotRef = useRef<THREE.AnimationAction | null>(null);
  const idleActionRef = useRef<THREE.AnimationAction | null>(null);
  const reactionMorphUntilRef = useRef<{ smirk: number; browRaise: number; expiresAt: number }>({
    smirk: 0,
    browRaise: 0,
    expiresAt: 0
  });
  const headYawOffsetRef = useRef(0);
  const headPitchOffsetRef = useRef(0);
  const blinkWeightRef = useRef(0);
  const additiveEmotePoseRef = useRef<AdditiveEmotePose>({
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

  const animController = useMemo(() => new CharacterAnimationController(), []);

  const lowerModelUrl = modelUrl.toLowerCase();
  const isZorroV4 = lowerModelUrl.includes("el_zorro_v4");
  const isZorroV3 = lowerModelUrl.includes("el_zorro_v3");
  const isZorroModern = isZorroV3 || isZorroV4;

  const hasEmbeddedSitting = useMemo(() => {
    return animations.some((a) => a.name.toLowerCase().includes("sit"));
  }, [animations]);

  const kinematicsOptionsRef = useRef({
    skipLegKinematics: hasEmbeddedSitting,
    skipArmKinematics: hasEmbeddedSitting,
    phaseOffset
  });

  useEffect(() => {
    kinematicsOptionsRef.current.skipLegKinematics = hasEmbeddedSitting;
    kinematicsOptionsRef.current.skipArmKinematics = hasEmbeddedSitting;
    kinematicsOptionsRef.current.phaseOffset = phaseOffset;
  }, [hasEmbeddedSitting, phaseOffset]);

  const {
    normalizedScene,
    detectedRigRefs,
    detectedExtraRefs,
    detectedRestQuats,
    detectedMorphMeshes,
    detectedLeftHand
  } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const clone = skeletonClone(scene);

    const detected: SkeletonRigRefs = {
      head: null,
      chest: null,
      leftUpperArm: null,
      rightUpperArm: null,
      leftForearm: null,
      rightForearm: null,
      leftHand: null,
      rightHand: null,
      leftUpperLeg: null,
      rightUpperLeg: null,
      leftLowerLeg: null,
      rightLowerLeg: null
    };
    const detectedExtra: ExtraRigRefs = {
      earL: null,
      earR: null,
      tailTip: null
    };
    const morphMeshes: THREE.Mesh[] = [];
    let leftHand: THREE.Bone | null = null;
    let foundExactHead = false;
    let foundExactChest = false;

    clone.traverse((obj) => {
      obj.frustumCulled = false;
      const isBone = (obj as THREE.Bone).isBone;

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences = [...mesh.morphTargetInfluences];
          morphMeshes.push(mesh);
        }

        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((mat) => {
          if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (stdMat.map) {
              stdMat.map.colorSpace = THREE.SRGBColorSpace;
            }
            if (!isZorroModern) {
              stdMat.metalness = Math.min(stdMat.metalness ?? 0.1, 0.25);
              stdMat.roughness = THREE.MathUtils.clamp(stdMat.roughness ?? 0.65, 0.35, 0.9);
            }
            stdMat.needsUpdate = true;
          }
        });
      }

      // Three.js GLTFLoader sanitizes node names (stripping '.', e.g. "hand.L" -> "handL").
      // Normalize bone names so both Blender raw names and glTF-sanitized names match reliably.
      const norm = normalizeBoneName(obj.name);

      if (isBone && (norm === "handl" || norm === "lefthand" || norm.endsWith("lefthand"))) {
        leftHand = obj as THREE.Bone;
        detected.leftHand = obj;
      }
      if (isBone && (norm === "handr" || norm === "righthand" || norm.endsWith("righthand"))) {
        detected.rightHand = obj;
      }

      if (isBone && norm === "head") {
        detected.head = obj;
        foundExactHead = true;
      } else if (!foundExactHead && (isBone || !detected.head)) {
        if (norm.includes("head") || norm.includes("cabeza")) {
          if (isBone || !detected.head) detected.head = obj;
        }
      }

      if (isBone && norm === "chest") {
        detected.chest = obj;
        foundExactChest = true;
      } else if (!foundExactChest && (isBone || !detected.chest)) {
        if (norm.includes("chest") || norm.includes("spine02") || norm.includes("spine") || norm.includes("torso")) {
          if (isBone || !detected.chest) detected.chest = obj;
        }
      }

      if (isBone && (norm === "earl" || norm === "leftear")) detectedExtra.earL = obj;
      if (isBone && (norm === "earr" || norm === "rightear")) detectedExtra.earR = obj;
      if (isBone && (norm === "tail03" || norm === "tail04")) {
        detectedExtra.tailTip = obj;
      } else if (isBone && norm === "tail02" && !detectedExtra.tailTip) {
        detectedExtra.tailTip = obj;
      }

      if (isBone || !detected.leftUpperArm) {
        if (norm === "upperarml" || norm.includes("upperarml") || norm === "leftarm" || norm.endsWith("leftarm")) {
          detected.leftUpperArm = obj;
        }
      }
      if (isBone || !detected.rightUpperArm) {
        if (norm === "upperarmr" || norm.includes("upperarmr") || norm === "rightarm" || norm.endsWith("rightarm")) {
          detected.rightUpperArm = obj;
        }
      }
      if (isBone || !detected.leftForearm) {
        if (norm === "forearml" || norm.includes("forearml") || norm.includes("lowerarml") || norm.endsWith("leftforearm")) {
          detected.leftForearm = obj;
        }
      }
      if (isBone || !detected.rightForearm) {
        if (norm === "forearmr" || norm.includes("forearmr") || norm.includes("lowerarmr") || norm.endsWith("rightforearm")) {
          detected.rightForearm = obj;
        }
      }
      if (isBone || !detected.leftUpperLeg) {
        if (norm === "thighl" || norm.includes("upperlegl") || norm.includes("thighl") || norm.endsWith("leftupleg")) {
          detected.leftUpperLeg = obj;
        }
      }
      if (isBone || !detected.rightUpperLeg) {
        if (norm === "thighr" || norm.includes("upperlegr") || norm.includes("thighr") || norm.endsWith("rightupleg")) {
          detected.rightUpperLeg = obj;
        }
      }
      if (isBone || !detected.leftLowerLeg) {
        if (norm === "shinl" || norm.includes("lowerlegl") || norm.includes("shinl") || norm.endsWith("leftleg")) {
          detected.leftLowerLeg = obj;
        }
      }
      if (isBone || !detected.rightLowerLeg) {
        if (norm === "shinr" || norm.includes("lowerlegr") || norm.includes("shinr") || norm.endsWith("rightleg")) {
          detected.rightLowerLeg = obj;
        }
      }
    });

    const restQuats = new Map<THREE.Object3D, THREE.Quaternion>();
    const captureRest = (obj: THREE.Object3D | null) => {
      if (obj) restQuats.set(obj, obj.quaternion.clone());
    };
    captureRest(detected.head);
    captureRest(detected.chest);
    captureRest(detected.leftUpperArm);
    captureRest(detected.rightUpperArm);
    captureRest(detected.leftForearm);
    captureRest(detected.rightForearm);
    captureRest(detected.leftHand);
    captureRest(detected.rightHand);
    captureRest(detectedExtra.earL);
    captureRest(detectedExtra.earR);
    captureRest(detectedExtra.tailTip);

    if (!hasEmbeddedSitting) {
      if (detected.leftUpperLeg) detected.leftUpperLeg.rotation.x = -1.48;
      if (detected.rightUpperLeg) detected.rightUpperLeg.rotation.x = -1.48;
      if (detected.leftLowerLeg) detected.leftLowerLeg.rotation.x = 1.48;
      if (detected.rightLowerLeg) detected.rightLowerLeg.rotation.x = 1.48;
      if (detected.leftUpperArm) detected.leftUpperArm.rotation.set(0, 0.35, 1.15);
      if (detected.rightUpperArm) detected.rightUpperArm.rotation.set(0, -0.35, -1.15);
      if (detected.leftForearm) detected.leftForearm.rotation.y = 0.95;
      if (detected.rightForearm) detected.rightForearm.rotation.y = -0.95;
    }

    const isRobot = lowerModelUrl.includes("robot");
    const isZorro = lowerModelUrl.includes("zorro");

    if (isZorroModern) {
      clone.scale.setScalar(0.83);
      // V4 sits flush on the Y=-0.230m chair cushion via pelvis offset; keep legacy -0.25 Y drop for V3 only.
      clone.position.set(0, isZorroV4 ? 0.0 : -0.25, 0);
      clone.rotation.y = 0;
      clone.updateMatrixWorld(true);
      return {
        normalizedScene: clone,
        detectedRigRefs: detected,
        detectedExtraRefs: detectedExtra,
        detectedRestQuats: restQuats,
        detectedMorphMeshes: morphMeshes,
        detectedLeftHand: leftHand
      };
    }

    if (
      isRobot ||
      lowerModelUrl.includes("seated") ||
      lowerModelUrl.includes("person") ||
      hasEmbeddedSitting
    ) {
      const baseScale = isRobot ? 0.28 : isZorro ? 0.78 : 0.74;
      clone.scale.setScalar(baseScale * robotScale);
      clone.position.set(0, 0.02, 0);
      if (isZorro) {
        clone.rotation.y = Math.PI;
      }
      clone.updateMatrixWorld(true);
      return {
        normalizedScene: clone,
        detectedRigRefs: detected,
        detectedExtraRefs: detectedExtra,
        detectedRestQuats: restQuats,
        detectedMorphMeshes: morphMeshes,
        detectedLeftHand: leftHand
      };
    }

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const targetHeight = 1.05 * robotScale;
    const rawHeight = size.y > 0.05 ? size.y : 1;
    const scaleFactor = targetHeight / rawHeight;

    clone.scale.setScalar(scaleFactor);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.x = -center.x * scaleFactor;
    clone.position.y = -box.min.y * scaleFactor;
    clone.position.z = -center.z * scaleFactor;
    clone.updateMatrixWorld(true);

    return {
      normalizedScene: clone,
      detectedRigRefs: detected,
      detectedExtraRefs: detectedExtra,
      detectedRestQuats: restQuats,
      detectedMorphMeshes: morphMeshes,
      detectedLeftHand: leftHand
    };
  }, [scene, robotScale, lowerModelUrl, hasEmbeddedSitting, isZorroModern, isZorroV4]);

  useLayoutEffect(() => {
    rigRefs.current = detectedRigRefs;
    extraRigRefs.current = detectedExtraRefs;
    restQuatsRef.current = detectedRestQuats;
    morphMeshesRef.current = detectedMorphMeshes;
  }, [detectedRigRefs, detectedExtraRefs, detectedRestQuats, detectedMorphMeshes]);

  const { actions, names, mixer } = useAnimations(animations, normalizedScene);

  useLayoutEffect(() => {
    if (!actions || names.length === 0) return;

    const idleAction =
      actions["Sitting"] ||
      actions["Person-sitting-"] ||
      actions["00-IDLE"] ||
      actions["Idle"] ||
      actions[names[0]];

    idleActionRef.current = idleAction ?? null;
    const animatedSet = new Set<string>();
    // V4 Sitting clip is authored as an 81-frame 3.375s seamless loop at 1.0x tempo
    const idleTimeScale = isZorroV4 ? 1.0 : 0.65;

    if (idleAction) {
      const clip = idleAction.getClip();
      for (let i = 0; i < clip.tracks.length; i++) {
        const trackName = clip.tracks[i].name;
        if (trackName.endsWith(".quaternion")) {
          const boneName = trackName.slice(0, -".quaternion".length);
          animatedSet.add(boneName);
          animatedSet.add(THREE.PropertyBinding.sanitizeNodeName(boneName));
        }
      }
      animatedIdleBonesRef.current = animatedSet;

      const clipDuration = clip.duration || 2.5;
      idleAction
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveTimeScale(idleTimeScale)
        .setEffectiveWeight(1)
        .play();
      // Desynchronize initial Sitting phase across seats so 2v2 avatars never breathe in lockstep
      idleAction.time = phaseOffset % clipDuration;
      mixer.update(0);

      if (!hasEmbeddedSitting) {
        if (detectedRigRefs.leftUpperLeg) detectedRigRefs.leftUpperLeg.rotation.x = -1.48;
        if (detectedRigRefs.rightUpperLeg) detectedRigRefs.rightUpperLeg.rotation.x = -1.48;
        if (detectedRigRefs.leftLowerLeg) detectedRigRefs.leftLowerLeg.rotation.x = 1.48;
        if (detectedRigRefs.rightLowerLeg) detectedRigRefs.rightLowerLeg.rotation.x = 1.48;
      }
      normalizedScene.updateMatrixWorld(true);
    } else {
      animatedIdleBonesRef.current = animatedSet;
    }

    const handleMixerFinished = (event: { action: THREE.AnimationAction }) => {
      if (activeOneShotRef.current && event.action === activeOneShotRef.current) {
        activeOneShotRef.current = null;
        const baseIdle = idleActionRef.current;
        if (baseIdle) {
          baseIdle
            .reset()
            .setLoop(THREE.LoopRepeat, Infinity)
            .setEffectiveTimeScale(idleTimeScale)
            .setEffectiveWeight(1)
            .fadeIn(0.25)
            .play();
        }
      }
    };

    mixer.addEventListener("finished", handleMixerFinished);

    return () => {
      mixer.removeEventListener("finished", handleMixerFinished);
      activeOneShotRef.current = null;
      idleAction?.stop();
      mixer.stopAllAction();
    };
  }, [actions, names, mixer, normalizedScene, hasEmbeddedSitting, detectedRigRefs, phaseOffset, isZorroV4]);

  useLayoutEffect(() => {
    // Legacy V3 derives hand-local card placement from seat space; V4 uses direct hand.L pinch props.
    if (!isZorroV3 || isZorroV4 || !detectedLeftHand || !groupRef.current || !handCardGroupRef.current) return;

    const anchor = getHandCardAnchor(
      groupRef.current,
      detectedLeftHand,
      ZORRO_HELD_CARDS_POSITION,
      ZORRO_HELD_CARDS_ROTATION
    );
    handCardGroupRef.current.position.fromArray(anchor.position);
    handCardGroupRef.current.quaternion.fromArray(anchor.quaternion);
    handCardGroupRef.current.scale.fromArray(anchor.scale);
  }, [isZorroV3, isZorroV4, detectedLeftHand, normalizedScene, phaseOffset]);

  const triggerEmbeddedClip = useMemo(() => {
    return (clipCandidates: string[]): boolean => {
      for (const clipName of clipCandidates) {
        const clipAction = actions[clipName];
        if (clipAction) {
          if (activeOneShotRef.current && activeOneShotRef.current !== clipAction) {
            activeOneShotRef.current.fadeOut(0.24);
          }
          idleActionRef.current?.fadeOut(0.26);
          clipAction.reset();
          clipAction.setLoop(THREE.LoopOnce, 1);
          clipAction.clampWhenFinished = false;
          clipAction.setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.26).play();
          activeOneShotRef.current = clipAction;
          return true;
        }
      }
      return false;
    };
  }, [actions]);

  useEffect(() => {
    const unsubCard = presentationBus.on("CARD_PLAYED", (data) => {
      if (data.playerId === playerId) {
        triggerEmbeddedClip(["PlayCard"]);
        const isHighTrump =
          (data.card.suit === Suit.ESPADA && (data.card.value === 1 || data.card.value === 7)) ||
          (data.card.suit === Suit.BASTO && data.card.value === 1) ||
          (data.card.suit === Suit.ORO && data.card.value === 7);
        animController.triggerState(
          isHighTrump ? CharacterMotionState.PLAY_CARD_SLAM : CharacterMotionState.PLAY_CARD_FORWARD,
          850
        );
        if (isHighTrump) {
          reactionMorphUntilRef.current = {
            smirk: 0.75,
            browRaise: 0.35,
            expiresAt: performance.now() + 1800
          };
        }
      } else {
        animController.lookAtTable(1400);
      }
    });

    const unsubDealt = presentationBus.on("CARD_DEALT", () => {
      animController.triggerState(CharacterMotionState.REORGANIZE_FAN, 1450);
    });

    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.callerPlayerId === playerId) {
        animController.triggerState(
          data.level === "vale_cuatro" || data.level === "retruco"
            ? CharacterMotionState.CALL_RETRUCO_INTENSE
            : CharacterMotionState.CALL_TRUCO_CHALLENGE,
          1550
        );
        reactionMorphUntilRef.current = {
          smirk: 0.85,
          browRaise: 0.45,
          expiresAt: performance.now() + 2000
        };
      } else {
        animController.lookAtOpponent(0, 1400);
      }
    });

    const unsubEnvido = presentationBus.on("ENVIDO_CALLED", (data) => {
      if (data.callerPlayerId === playerId) {
        animController.triggerState(CharacterMotionState.CALL_ENVIDO_CASUAL, 1350);
      } else {
        animController.lookAtOpponent(0, 1200);
      }
    });

    const unsubCallResponse = presentationBus.on("CALL_RESPONSE", (data) => {
      if (data.responderPlayerId === playerId) {
        if (data.accepted) {
          animController.triggerState(CharacterMotionState.CALL_TRUCO_CHALLENGE, 1000);
          reactionMorphUntilRef.current = {
            smirk: 0.65,
            browRaise: 0.3,
            expiresAt: performance.now() + 1400
          };
        } else {
          animController.triggerState(CharacterMotionState.CALL_NO_QUIERO, 1350);
        }
      } else {
        animController.lookAtOpponent(0, 1000);
      }
    });

    const unsubTurn = presentationBus.on("TURN_CHANGED", (data) => {
      if (data.currentTurnPlayerId === playerId) {
        animController.triggerState(CharacterMotionState.THINKING_CHIN, 1600);
      }
    });

    const handleOutcome = (winnerTeamId: string | "TIE") => {
      if (teamId && winnerTeamId === teamId) {
        triggerEmbeddedClip(["Celebrate"]);
        animController.triggerState(CharacterMotionState.WIN_CELEBRATE, 2200);
        reactionMorphUntilRef.current = {
          smirk: 0.9,
          browRaise: 0.5,
          expiresAt: performance.now() + 2600
        };
      } else if (teamId && winnerTeamId !== "TIE") {
        triggerEmbeddedClip(["LoseReaction"]);
        animController.triggerState(CharacterMotionState.LOSE_DISAPPOINT, 2000);
      }
    };

    const unsubRound = presentationBus.on("ROUND_OUTCOME", (data) => {
      handleOutcome(data.winnerTeamId);
    });

    const unsubMatch = presentationBus.on("MATCH_OUTCOME", (data) => {
      handleOutcome(data.winnerTeamId);
    });

    const emoteMotionMap: Record<PublicEmoteType, CharacterMotionState> = {
      [PublicEmoteType.LAUGH]: CharacterMotionState.EMOTE_LAUGH,
      [PublicEmoteType.TABLE_SLAM]: CharacterMotionState.EMOTE_TABLE_SLAM,
      [PublicEmoteType.IRONIC_APPLAUSE]: CharacterMotionState.EMOTE_IRONIC_APPLAUSE,
      [PublicEmoteType.RAISE_GLASS]: CharacterMotionState.EMOTE_RAISE_GLASS,
      [PublicEmoteType.TIP_HAT]: CharacterMotionState.EMOTE_TIP_HAT,
      [PublicEmoteType.POINT_RIVAL]: CharacterMotionState.EMOTE_POINT_RIVAL
    };

    const unsubEmote = presentationBus.on("PUBLIC_EMOTE", (data) => {
      if (useGameStore.getState().accessibilitySettings.reduceEffects) return;

      if (data.senderPlayerId === playerId) {
        const motionState = emoteMotionMap[data.emote] ?? CharacterMotionState.EMOTE_LAUGH;
        animController.triggerState(motionState, 1650);
        reactionMorphUntilRef.current = {
          smirk: data.emote === PublicEmoteType.LAUGH || data.emote === PublicEmoteType.IRONIC_APPLAUSE ? 0.95 : 0.65,
          browRaise: data.emote === PublicEmoteType.POINT_RIVAL || data.emote === PublicEmoteType.TIP_HAT ? 0.75 : 0.3,
          expiresAt: performance.now() + 1650
        };
      } else {
        animController.lookAtOpponent(0, 1200);
      }
    });

    return () => {
      unsubCard();
      unsubDealt();
      unsubTruco();
      unsubEnvido();
      unsubCallResponse();
      unsubTurn();
      unsubRound();
      unsubMatch();
      unsubEmote();
    };
  }, [playerId, teamId, animController, triggerEmbeddedClip]);

  useEffect(() => {
    if (isCurrentTurn) {
      animController.triggerState(CharacterMotionState.THINKING_CHIN, 1300);
    }
  }, [isCurrentTurn, animController]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const pt = t + phaseOffset;
    const now = performance.now();

    if (groupRef.current) {
      groupRef.current.position.y = isCurrentTurn
        ? position[1] + Math.sin(pt * 1.4) * 0.004
        : position[1];
    }

    if (!activeOneShotRef.current) {
      if (hasEmbeddedSitting) {
        const rig = rigRefs.current;
        const extra = extraRigRefs.current;
        const animatedBones = animatedIdleBonesRef.current;
        const restQuats = restQuatsRef.current;

        // Resolve gaze priority: procedural event glance > manual look matrix > living idle saccades
        let targetYaw = 0;
        let targetPitch = 0.03;
        if (animController.getProceduralLookTarget(now, _lookScratch)) {
          targetYaw = _lookScratch.yaw;
          targetPitch = _lookScratch.pitch;
        } else if (look) {
          targetYaw = (look.col - 1) * -0.28;
          targetPitch = (look.row - 1) * 0.18;
        } else {
          // Desynchronized natural micro-saccades between rival, table center, and own card fan
          const saccadeSlot = Math.floor(pt / 3.8);
          const saccadeHash = Math.sin(saccadeSlot * 127.1 + phaseOffset * 31.7);
          if (saccadeHash > 0.45 && cardCount > 0) {
            // Brief sly glance down-left toward own cards
            targetYaw = 0.11;
            targetPitch = 0.14;
          } else if (saccadeHash < -0.45) {
            // Glance at table center / rival side
            targetYaw = -0.10;
            targetPitch = 0.11;
          } else {
            // Eye contact across the table with subtle organic drift
            targetYaw = Math.sin(pt * 0.37) * 0.045;
            targetPitch = 0.02 + Math.cos(pt * 0.48) * 0.015;
          }
        }

        const lookAlpha = 1 - Math.exp(-3.8 * dt);
        headYawOffsetRef.current = THREE.MathUtils.lerp(headYawOffsetRef.current, targetYaw, lookAlpha);
        headPitchOffsetRef.current = THREE.MathUtils.lerp(headPitchOffsetRef.current, targetPitch, lookAlpha);

        const additivePose = additiveEmotePoseRef.current;
        const hasActiveGesture = animController.populateEmbeddedAdditivePose(pt, additivePose, cardCount);
        const activeState = animController.getActiveMotionState(now);

        // Layer ALL additive bone rotations via quaternion multiplication (zero Euler overwrite)
        applyAdditiveBoneRotation(
          rig.chest,
          additivePose.chestPitch,
          0,
          0,
          animatedBones,
          restQuats
        );
        applyAdditiveBoneRotation(
          rig.head,
          headPitchOffsetRef.current + additivePose.headPitch,
          headYawOffsetRef.current + additivePose.headYaw,
          0,
          animatedBones,
          restQuats
        );

        if (isZorroV4) {
          // Verified RIG_DonRenzo_V4 local bone axes in Sitting pose (post hand/finger roll alignment):
          // hand.L local +X = wrist pitch; forearm.R/hand.R local +X = flex/lift up, local +Z = inward swing
          applyAdditiveBoneRotation(
            rig.leftUpperArm,
            additivePose.leftArmX * 0.55,
            0,
            -additivePose.leftArmX,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.leftForearm,
            0,
            additivePose.leftForearmY,
            0,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.leftHand,
            additivePose.leftHandPitch,
            0,
            0,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightUpperArm,
            additivePose.rightArmZ,
            0,
            additivePose.rightArmX,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightForearm,
            additivePose.rightForearmX,
            0,
            -additivePose.rightArmZ * 0.35,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightHand,
            additivePose.rightHandPitch,
            0,
            0,
            animatedBones,
            restQuats
          );
        } else if (isZorroV3) {
          // Legacy RIG_DonRenzo_V3 local bone axes
          applyAdditiveBoneRotation(
            rig.leftUpperArm,
            additivePose.leftArmX * 0.55,
            0,
            -additivePose.leftArmX,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.leftForearm,
            0,
            additivePose.leftForearmY,
            0,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.leftHand,
            0,
            0,
            additivePose.leftHandPitch,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightUpperArm,
            additivePose.rightArmZ,
            0,
            additivePose.rightArmX,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightForearm,
            -additivePose.rightArmZ * 0.35,
            0,
            additivePose.rightForearmX,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(
            rig.rightHand,
            0,
            0,
            additivePose.rightHandPitch,
            animatedBones,
            restQuats
          );
        } else {
          // Generic embedded-sitting fallback axes
          applyAdditiveBoneRotation(rig.leftUpperArm, additivePose.leftArmX, 0, 0, animatedBones, restQuats);
          applyAdditiveBoneRotation(rig.leftForearm, 0, additivePose.leftForearmY, 0, animatedBones, restQuats);
          applyAdditiveBoneRotation(rig.leftHand, additivePose.leftHandPitch, 0, 0, animatedBones, restQuats);
          applyAdditiveBoneRotation(
            rig.rightUpperArm,
            -additivePose.rightArmX,
            0,
            additivePose.rightArmZ,
            animatedBones,
            restQuats
          );
          applyAdditiveBoneRotation(rig.rightForearm, -additivePose.rightForearmX, 0, 0, animatedBones, restQuats);
          applyAdditiveBoneRotation(rig.rightHand, additivePose.rightHandPitch, 0, 0, animatedBones, restQuats);
        }

        // Organic asymmetric ear flicks & reactive perk/droop over Sitting idle
        const earSlot = pt % 4.9;
        const earFlickL = earSlot < 0.24 ? Math.sin((earSlot / 0.24) * Math.PI) * 0.095 : 0;
        const earSlotR = (pt + 2.3) % 6.1;
        const earFlickR = earSlotR < 0.22 ? Math.sin((earSlotR / 0.22) * Math.PI) * 0.08 : 0;
        const earReactPitch =
          activeState === CharacterMotionState.CALL_TRUCO_CHALLENGE ||
          activeState === CharacterMotionState.CALL_RETRUCO_INTENSE ||
          activeState === CharacterMotionState.THINKING_CHIN
            ? -0.08
            : activeState === CharacterMotionState.LOSE_DISAPPOINT ||
              activeState === CharacterMotionState.CALL_NO_QUIERO
            ? 0.14
            : 0;
        applyAdditiveBoneRotation(
          extra.earL,
          earReactPitch + Math.sin(pt * 0.9) * 0.02,
          0,
          Math.sin(pt * 0.78) * 0.032 + earFlickL,
          animatedBones,
          restQuats
        );
        applyAdditiveBoneRotation(
          extra.earR,
          earReactPitch - Math.sin(pt * 0.85 + 0.5) * 0.018,
          0,
          -Math.sin(pt * 0.78 + 0.45) * 0.032 - earFlickR,
          animatedBones,
          restQuats
        );

        // Smooth multi-harmonic bushy tail wag (livelier when active turn or emoting)
        const tailEnergy = isCurrentTurn || hasActiveGesture ? 1.45 : 1.0;
        const tailSway = (Math.sin(pt * 0.95) * 0.075 + Math.sin(pt * 2.1 + 0.8) * 0.025) * tailEnergy;
        const tailLift = Math.cos(pt * 0.72 + 0.3) * 0.035 * tailEnergy;
        applyAdditiveBoneRotation(extra.tailTip, tailLift, 0, tailSway, animatedBones, restQuats);
      } else {
        animController.update(t, rigRefs.current, look, activeSignal, cardCount, kinematicsOptionsRef.current);

        if (rigRefs.current.leftLowerLeg && rigRefs.current.rightLowerLeg) {
          rigRefs.current.leftLowerLeg.rotation.x = THREE.MathUtils.lerp(
            rigRefs.current.leftLowerLeg.rotation.x,
            1.45,
            0.12
          );
          rigRefs.current.rightLowerLeg.rotation.x = THREE.MathUtils.lerp(
            rigRefs.current.rightLowerLeg.rotation.x,
            1.45,
            0.12
          );
        }
      }
    }

    if (morphMeshesRef.current.length > 0) {
      const hasActiveReaction = now < reactionMorphUntilRef.current.expiresAt;

      // Natural jittered blink cadence with occasional double-blinks + asymmetric close/open curve
      const BLINK_SLOT_DURATION = 4.3;
      const blinkSlot = Math.floor(pt / BLINK_SLOT_DURATION);
      const blinkSlotTime = pt - blinkSlot * BLINK_SLOT_DURATION;
      const blinkHash = Math.abs(Math.sin(blinkSlot * 12.9898 + phaseOffset * 78.233));
      const primaryStart = 0.35 + blinkHash * 1.55;
      const inPrimaryBlink = blinkSlotTime >= primaryStart && blinkSlotTime <= primaryStart + 0.125;
      const hasDoubleBlink = blinkHash > 0.72;
      const doubleStart = primaryStart + 0.30;
      const inDoubleBlink =
        hasDoubleBlink && blinkSlotTime >= doubleStart && blinkSlotTime <= doubleStart + 0.115;

      const rawBlinkTarget =
        activeSignal === SignalType.WINK ? 0.0 : inPrimaryBlink || inDoubleBlink ? 1.0 : 0.0;
      const blinkRate = rawBlinkTarget > blinkWeightRef.current ? 26 : 16;
      const blinkAlpha = Math.min(1, dt * blinkRate);
      blinkWeightRef.current = THREE.MathUtils.lerp(blinkWeightRef.current, rawBlinkTarget, blinkAlpha);
      const blinkVal = blinkWeightRef.current;

      const winkTarget = activeSignal === SignalType.WINK ? 1.0 : 0.0;
      const browTarget =
        activeSignal === SignalType.EYEBROWS
          ? 1.0
          : hasActiveReaction
          ? reactionMorphUntilRef.current.browRaise
          : 0.0;
      const mouthLeftTarget = activeSignal === SignalType.MOUTH_LEFT ? 1.0 : 0.0;
      const mouthRightTarget = activeSignal === SignalType.MOUTH_RIGHT ? 1.0 : 0.0;
      const kissTarget = activeSignal === SignalType.KISS ? 1.0 : 0.0;
      const smirkTarget =
        activeSignal === SignalType.KISS
          ? 0.45
          : hasActiveReaction
          ? reactionMorphUntilRef.current.smirk
          : isCurrentTurn && !activeSignal
          ? 0.22
          : 0.0;

      const morphLerp = 1 - Math.exp(-8 * dt);
      const winkLerp = 1 - Math.exp(-18 * dt);
      const meshes = morphMeshesRef.current;

      for (let m = 0; m < meshes.length; m++) {
        const mesh = meshes[m];
        const dict = mesh.morphTargetDictionary;
        const influences = mesh.morphTargetInfluences;
        if (!dict || !influences) continue;

        const setTarget = (key: string, target: number, alpha: number = morphLerp) => {
          const idx = dict[key];
          if (idx !== undefined) {
            influences[idx] = THREE.MathUtils.lerp(influences[idx] ?? 0, target, alpha);
          }
        };

        const blinkIdx = dict["blink"];
        if (blinkIdx !== undefined) {
          influences[blinkIdx] = blinkVal;
        }
        setTarget("winkLeft", winkTarget, winkLerp);
        setTarget("browRaise", browTarget);
        setTarget("mouthLeft", mouthLeftTarget);
        setTarget("mouthRight", mouthRightTarget);
        setTarget("smirk", smirkTarget);
        setTarget("kissPout", kissTarget);

        setTarget("wink_L", winkTarget, winkLerp);
        setTarget("brow_raise_both", browTarget);
        setTarget("mouth_side_L", mouthLeftTarget);
        setTarget("mouth_side_R", mouthRightTarget);
        setTarget("mouth_pout", kissTarget);
      }
    }
  });

  const cardFan = cardCount > 0 && Array.from({ length: cardCount }).map((_, cIdx) => {
    const center = (cardCount - 1) / 2;
    const offset = cIdx - center;
    const cardX = offset * 0.052;
    const cardY = -Math.abs(offset) * 0.01;
    const cardZ = -Math.abs(offset) * 0.012;
    const rotZ = -offset * 0.18;

    return (
      <group key={cIdx} position={[cardX, cardY, cardZ]} rotation={[0, 0, rotZ]} scale={[0.92, 0.92, 0.92]}>
        <Card3D position={[0, 0, 0]} rotation={[0, 0, 0]} isFaceDown={true} isPlayable={false} />
      </group>
    );
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <primitive object={normalizedScene} />
      {isZorroV4 && detectedLeftHand
        ? createPortal(
            <group
              ref={handCardGroupRef}
              position={ZORRO_V4_HAND_PINCH_POSITION}
              rotation={ZORRO_V4_HAND_PINCH_ROTATION}
              scale={ZORRO_V4_HAND_PINCH_SCALE}
            >
              {cardFan}
            </group>,
            detectedLeftHand
          )
        : isZorroV3 && detectedLeftHand
        ? createPortal(<group ref={handCardGroupRef}>{cardFan}</group>, detectedLeftHand)
        : cardCount > 0 && (
            <group
              position={
                isZorroV4
                  ? ZORRO_V4_FALLBACK_CARDS_POSITION
                  : isZorroV3
                  ? ZORRO_HELD_CARDS_POSITION
                  : [0, 0.76, 0.42]
              }
              rotation={
                isZorroV4
                  ? ZORRO_V4_FALLBACK_CARDS_ROTATION
                  : isZorroV3
                  ? ZORRO_HELD_CARDS_ROTATION
                  : [-0.16, 0, 0]
              }
            >
              {cardFan}
            </group>
          )}
    </group>
  );
};

interface GLBErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface GLBErrorBoundaryState {
  hasError: boolean;
}

class GLBErrorBoundary extends React.Component<GLBErrorBoundaryProps, GLBErrorBoundaryState> {
  constructor(props: GLBErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): GLBErrorBoundaryState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const GLBCharacterLoader: React.FC<GLBCharacterLoaderProps> = (props) => {
  const candidateUrl = props.modelUrl || `/models/${props.character}.glb`;
  const regEntry = CHARACTER_REGISTRY.find(
    (c) => c.id === props.character || c.modelUrl === candidateUrl
  );
  const shouldLoadGLB = regEntry ? regEntry.hasRealGLB : true;

  const fallback = (
    <HumanoidCharacter
      character={props.character}
      displayName={props.displayName}
      isCurrentTurn={props.isCurrentTurn}
      activeSignal={props.activeSignal}
      look={props.look}
      cardCount={props.cardCount}
      position={props.position}
      rotation={props.rotation}
    />
  );

  if (!shouldLoadGLB) {
    return fallback;
  }

  return (
    <GLBErrorBoundary key={candidateUrl} fallback={fallback}>
      <Suspense fallback={fallback}>
        <GLBMeshRenderer
          modelUrl={candidateUrl}
          look={props.look}
          cardCount={props.cardCount}
          isCurrentTurn={props.isCurrentTurn}
          activeSignal={props.activeSignal}
          position={props.position || [0, 0, 0]}
          rotation={props.rotation || [0, 0, 0]}
          playerId={props.playerId}
          seat={props.seat}
          teamId={props.teamId}
        />
      </Suspense>
    </GLBErrorBoundary>
  );
};
