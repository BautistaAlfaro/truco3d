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

useGLTF.preload("/models/el_zorro_v3.glb");

const ZORRO_HELD_CARDS_POSITION: [number, number, number] = [0.10, 0.76, 0.075];
const ZORRO_HELD_CARDS_ROTATION: [number, number, number] = [-0.14, -0.22, 0.08];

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
  const additiveEmotePoseRef = useRef<AdditiveEmotePose>({
    headPitch: 0,
    headYaw: 0,
    chestPitch: 0,
    rightArmX: 0,
    rightArmZ: 0,
    rightForearmX: 0
  });

  const animController = useMemo(() => new CharacterAnimationController(), []);

  const isZorroV3 = modelUrl.toLowerCase().includes("el_zorro_v3");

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

  const { normalizedScene, detectedRigRefs, detectedExtraRefs, detectedMorphMeshes, detectedLeftHand } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const clone = skeletonClone(scene);

    const detected: SkeletonRigRefs = {
      head: null,
      chest: null,
      leftUpperArm: null,
      rightUpperArm: null,
      leftForearm: null,
      rightForearm: null,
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
            if (!isZorroV3) {
              stdMat.metalness = Math.min(stdMat.metalness ?? 0.1, 0.25);
              stdMat.roughness = THREE.MathUtils.clamp(stdMat.roughness ?? 0.65, 0.35, 0.9);
            }
            stdMat.needsUpdate = true;
          }
        });
      }

      const n = obj.name.toLowerCase();
      if (isBone && n === "hand.l") leftHand = obj as THREE.Bone;
      if (isBone || !detected.head) {
        if (n === "head" || n.includes("head") || n.includes("cabeza")) {
          if (isBone || !detected.head) detected.head = obj;
        }
      }
      if ((isBone || !detected.chest) && (n === "chest" || n.includes("chest") || n.includes("spine") || n.includes("torso"))) {
        if (isBone || !detected.chest) detected.chest = obj;
      }
      if (isBone && n === "ear.l") detectedExtra.earL = obj;
      if (isBone && n === "ear.r") detectedExtra.earR = obj;
      if (isBone && (n === "tail.02" || n === "tail.03")) detectedExtra.tailTip = obj;
      if (n.includes("upper_arm.l") || n.includes("upperarm.l") || n.includes("leftarm")) detected.leftUpperArm = obj;
      if (n.includes("upper_arm.r") || n.includes("upperarm.r") || n.includes("rightarm")) detected.rightUpperArm = obj;
      if (n.includes("lower_arm.l") || n.includes("lowerarm.l") || n.includes("forearm.l") || n.includes("leftforearm")) detected.leftForearm = obj;
      if (n.includes("lower_arm.r") || n.includes("lowerarm.r") || n.includes("forearm.r") || n.includes("rightforearm")) detected.rightForearm = obj;
      if (n.includes("upper_leg.l") || n.includes("upperleg.l") || n.includes("thigh.l") || n.includes("leftupleg")) detected.leftUpperLeg = obj;
      if (n.includes("upper_leg.r") || n.includes("upperleg.r") || n.includes("thigh.r") || n.includes("rightupleg")) detected.rightUpperLeg = obj;
      if (n.includes("lower_leg.l") || n.includes("lowerleg.l") || n.includes("shin.l") || n.includes("leftleg")) detected.leftLowerLeg = obj;
      if (n.includes("lower_leg.r") || n.includes("lowerleg.r") || n.includes("shin.r") || n.includes("rightleg")) detected.rightLowerLeg = obj;
    });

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

    const isRobot = modelUrl.toLowerCase().includes("robot");
    const isZorro = modelUrl.toLowerCase().includes("zorro");

    if (isZorroV3) {
      clone.scale.setScalar(0.83);
      clone.position.set(0, -0.25, 0);
      clone.rotation.y = 0;
      clone.updateMatrixWorld(true);
      return {
        normalizedScene: clone,
        detectedRigRefs: detected,
        detectedExtraRefs: detectedExtra,
        detectedMorphMeshes: morphMeshes,
        detectedLeftHand: leftHand
      };
    }

    if (
      isRobot ||
      modelUrl.toLowerCase().includes("seated") ||
      modelUrl.toLowerCase().includes("person") ||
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
      detectedMorphMeshes: morphMeshes,
      detectedLeftHand: leftHand
    };
  }, [scene, robotScale, modelUrl, hasEmbeddedSitting, isZorroV3]);

  useLayoutEffect(() => {
    rigRefs.current = detectedRigRefs;
    extraRigRefs.current = detectedExtraRefs;
    morphMeshesRef.current = detectedMorphMeshes;
  }, [detectedRigRefs, detectedExtraRefs, detectedMorphMeshes]);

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

    if (idleAction) {
      const clipDuration = idleAction.getClip().duration || 2.5;
      idleAction
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveTimeScale(0.55)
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
    }

    const handleMixerFinished = (event: { action: THREE.AnimationAction }) => {
      if (activeOneShotRef.current && event.action === activeOneShotRef.current) {
        activeOneShotRef.current = null;
        const baseIdle = idleActionRef.current;
        if (baseIdle) {
          baseIdle
            .reset()
            .setLoop(THREE.LoopRepeat, Infinity)
            .setEffectiveTimeScale(1)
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
  }, [actions, names, mixer, normalizedScene, hasEmbeddedSitting, detectedRigRefs, phaseOffset]);

  useLayoutEffect(() => {
    if (!isZorroV3 || !detectedLeftHand || !groupRef.current || !handCardGroupRef.current) return;

    const anchor = getHandCardAnchor(
      groupRef.current,
      detectedLeftHand,
      ZORRO_HELD_CARDS_POSITION,
      ZORRO_HELD_CARDS_ROTATION
    );
    handCardGroupRef.current.position.fromArray(anchor.position);
    handCardGroupRef.current.quaternion.fromArray(anchor.quaternion);
    handCardGroupRef.current.scale.fromArray(anchor.scale);
  }, [isZorroV3, detectedLeftHand, normalizedScene, phaseOffset]);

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
          750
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

    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.callerPlayerId === playerId) {
        animController.triggerState(
          data.level === "vale_cuatro"
            ? CharacterMotionState.CALL_RETRUCO_INTENSE
            : CharacterMotionState.CALL_TRUCO_CHALLENGE,
          1500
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
        animController.triggerState(CharacterMotionState.CALL_ENVIDO_CASUAL, 1300);
      } else {
        animController.lookAtOpponent(0, 1200);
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
        animController.triggerState(motionState, 1600);
        reactionMorphUntilRef.current = {
          smirk: data.emote === PublicEmoteType.LAUGH || data.emote === PublicEmoteType.IRONIC_APPLAUSE ? 0.95 : 0.65,
          browRaise: data.emote === PublicEmoteType.POINT_RIVAL || data.emote === PublicEmoteType.TIP_HAT ? 0.75 : 0.3,
          expiresAt: performance.now() + 1600
        };
      } else {
        animController.lookAtOpponent(0, 1200);
      }
    });

    return () => {
      unsubCard();
      unsubTruco();
      unsubEnvido();
      unsubTurn();
      unsubRound();
      unsubMatch();
      unsubEmote();
    };
  }, [playerId, teamId, animController, triggerEmbeddedClip]);

  useEffect(() => {
    if (isCurrentTurn) {
      animController.triggerState(CharacterMotionState.THINKING_CHIN, 1200);
    }
  }, [isCurrentTurn, animController]);

  useFrame((state, delta) => {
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
        const targetYaw = look ? (look.col - 1) * -0.28 : Math.sin(pt * 0.35) * 0.04;
        const targetPitch = look ? (look.row - 1) * 0.18 : 0.04 + Math.cos(pt * 0.45) * 0.01;
        const lookAlpha = Math.min(1, delta * 2.5);
        headYawOffsetRef.current = THREE.MathUtils.lerp(headYawOffsetRef.current, targetYaw, lookAlpha);
        headPitchOffsetRef.current = THREE.MathUtils.lerp(headPitchOffsetRef.current, targetPitch, lookAlpha);

        const additivePose = additiveEmotePoseRef.current;
        const hasAdditiveEmote = animController.populateEmbeddedAdditivePose(pt, additivePose);

        if (rigRefs.current.head) {
          rigRefs.current.head.rotation.y += headYawOffsetRef.current + (hasAdditiveEmote ? additivePose.headYaw : 0);
          rigRefs.current.head.rotation.x += headPitchOffsetRef.current + (hasAdditiveEmote ? additivePose.headPitch : 0);
        }
        if (hasAdditiveEmote) {
          if (rigRefs.current.chest) {
            rigRefs.current.chest.rotation.x += additivePose.chestPitch;
          }
          if (rigRefs.current.rightUpperArm) {
            rigRefs.current.rightUpperArm.rotation.x += additivePose.rightArmX;
            rigRefs.current.rightUpperArm.rotation.z += additivePose.rightArmZ;
          }
          if (rigRefs.current.rightForearm) {
            rigRefs.current.rightForearm.rotation.x += additivePose.rightForearmX;
          }
        }
        // Subtle calm ear & tail sway over Sitting idle
        if (extraRigRefs.current.earL) {
          extraRigRefs.current.earL.rotation.z += Math.sin(pt * 0.75) * 0.022;
        }
        if (extraRigRefs.current.earR) {
          extraRigRefs.current.earR.rotation.z -= Math.sin(pt * 0.75 + 0.4) * 0.022;
        }
        if (extraRigRefs.current.tailTip) {
          extraRigRefs.current.tailTip.rotation.y += Math.sin(pt * 0.6) * 0.03;
        }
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
      const blinkCycle = pt % 5.8;
      const naturalBlink =
        activeSignal === SignalType.WINK
          ? 0
          : blinkCycle < 0.26
          ? Math.sin((blinkCycle / 0.26) * Math.PI) * 0.78
          : 0;

      const winkTarget = activeSignal === SignalType.WINK ? 1.0 : 0.0;
      const browTarget =
        activeSignal === SignalType.EYEBROWS
          ? 1.0
          : hasActiveReaction
          ? reactionMorphUntilRef.current.browRaise
          : 0.0;
      const mouthLeftTarget = activeSignal === SignalType.MOUTH_LEFT ? 1.0 : 0.0;
      const mouthRightTarget = activeSignal === SignalType.MOUTH_RIGHT ? 1.0 : 0.0;
      const smirkTarget =
        activeSignal === SignalType.KISS
          ? 0.9
          : hasActiveReaction
          ? reactionMorphUntilRef.current.smirk
          : isCurrentTurn && !activeSignal
          ? 0.18
          : 0.0;

      const morphLerp = Math.min(1, delta * 6);
      const meshes = morphMeshesRef.current;

      for (let m = 0; m < meshes.length; m++) {
        const mesh = meshes[m];
        const dict = mesh.morphTargetDictionary;
        const influences = mesh.morphTargetInfluences;
        if (!dict || !influences) continue;

        const setTarget = (key: string, target: number) => {
          const idx = dict[key];
          if (idx !== undefined) {
            influences[idx] = THREE.MathUtils.lerp(influences[idx] ?? 0, target, morphLerp);
          }
        };

        setTarget("blink", naturalBlink);
        setTarget("winkLeft", winkTarget);
        setTarget("browRaise", browTarget);
        setTarget("mouthLeft", mouthLeftTarget);
        setTarget("mouthRight", mouthRightTarget);
        setTarget("smirk", smirkTarget);

        setTarget("wink_L", winkTarget);
        setTarget("brow_raise_both", browTarget);
        setTarget("mouth_side_L", mouthLeftTarget);
        setTarget("mouth_side_R", mouthRightTarget);
        setTarget("mouth_pout", activeSignal === SignalType.KISS ? 1.0 : 0.0);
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
      {isZorroV3 && detectedLeftHand
        ? createPortal(<group ref={handCardGroupRef}>{cardFan}</group>, detectedLeftHand)
        : cardCount > 0 && (
            <group
              position={isZorroV3 ? ZORRO_HELD_CARDS_POSITION : [0, 0.76, 0.42]}
              rotation={isZorroV3 ? ZORRO_HELD_CARDS_ROTATION : [-0.16, 0, 0]}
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
