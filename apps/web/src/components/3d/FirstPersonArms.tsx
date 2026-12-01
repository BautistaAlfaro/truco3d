"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Card } from "@liars-truco/shared";
import { presentationBus } from "../../presentation/presentation-bus";
import { useGameStore } from "../../store/game-store";
import { Card3D } from "./Card3D";
import { localCardThrowState, localHandInteractionState } from "./LocalPlayerHand";
import {
  normalizeBoneName,
  normalizeClipStartZero
} from "./characters/CharacterAnimationController";

const ZORRO_MODEL_PATH = "/models/el_zorro_v4.glb";
useGLTF.preload(ZORRO_MODEL_PATH);

const VISIBLE_ARM_MESHES = new Set(["Zorro_Sleeves", "Zorro_Arms", "Zorro_Claws"]);
const SLEEVE_FOREARM_MAX_Y = 1.222;
const NOOP_RAYCAST: THREE.Object3D["raycast"] = () => {};

// Pre-allocated scratch math objects (zero allocations in useFrame)
const _fpEuler = new THREE.Euler(0, 0, 0, "XYZ");
const _fpQuat = new THREE.Quaternion();

interface FirstPersonArmsProps {
  cardCount: number;
  localPlayerId: string | null;
  isMyTurn: boolean;
}

interface RestBoneEntry {
  bone: THREE.Object3D;
  postMixer: THREE.Quaternion;
}

const clamp = (v: number, min: number, max: number): number =>
  v <= min ? min : v >= max ? max : v;

const smootherstep01 = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/**
 * Strips upper-bicep and deltoid shoulder triangles from cloned Zorro_Sleeves so only
 * the lower elbow gather and double-rolled linen cuff render near the forearms,
 * preventing any sleeve geometry from clipping in front of the first-person camera lens.
 */
const trimSleeveToForearmCuff = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  const geom = geometry.clone();
  const pos = geom.getAttribute("position");
  if (!pos) return geom;

  const index = geom.getIndex();
  const keptIndices: number[] = [];

  if (index) {
    const arr = index.array;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      if (
        pos.getY(a) <= SLEEVE_FOREARM_MAX_Y &&
        pos.getY(b) <= SLEEVE_FOREARM_MAX_Y &&
        pos.getY(c) <= SLEEVE_FOREARM_MAX_Y
      ) {
        keptIndices.push(a, b, c);
      }
    }
  } else {
    for (let i = 0; i + 2 < pos.count; i += 3) {
      if (
        pos.getY(i) <= SLEEVE_FOREARM_MAX_Y &&
        pos.getY(i + 1) <= SLEEVE_FOREARM_MAX_Y &&
        pos.getY(i + 2) <= SLEEVE_FOREARM_MAX_Y
      ) {
        keptIndices.push(i, i + 1, i + 2);
      }
    }
  }

  geom.setIndex(keptIndices);
  geom.computeBoundingSphere();
  return geom;
};

const applyFPArmOffset = (
  bone: THREE.Object3D | null,
  dx: number,
  dy: number,
  dz: number
): void => {
  if (!bone || (dx === 0 && dy === 0 && dz === 0)) return;
  _fpEuler.set(dx, dy, dz, "XYZ");
  _fpQuat.setFromEuler(_fpEuler);
  bone.quaternion.multiply(_fpQuat);
};

export const FirstPersonArms: React.FC<FirstPersonArmsProps> = ({
  cardCount,
  localPlayerId,
  isMyTurn
}) => {
  const { scene, animations } = useGLTF(ZORRO_MODEL_PATH);
  const rigRootRef = useRef<THREE.Group>(null);
  const thrownCardGroupRef = useRef<THREE.Group>(null);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);
  const currentLook = useGameStore((s) => s.currentLook);

  const [carriedCard, setCarriedCard] = useState<Card | null>(null);
  const activeCarriedIdRef = useRef("");

  const callGestureUntilRef = useRef(0);
  const callGestureDurationRef = useRef(900);
  const cardHoldSmoothRef = useRef(cardCount > 0 ? 1 : 0);
  const turnSmoothRef = useRef(isMyTurn ? 1 : 0);

  // Smooth damped right-arm pose scalars (zero pops entering/leaving grab/throw/hover)
  const rightPoseSmoothRef = useRef({
    armX: 0.11,
    armZ: -0.08,
    forearmX: 0.25,
    handPitch: 0.06,
    pinch: 0
  });

  const {
    clonedArms,
    armRig,
    restEntries,
    sleeveMeshes
  } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const clone = skeletonClone(scene);
    clone.scale.setScalar(0.83);
    clone.rotation.y = 0;

    const rig = {
      leftUpperArm: null as THREE.Object3D | null,
      leftForearm: null as THREE.Object3D | null,
      leftHand: null as THREE.Object3D | null,
      thumb01L: null as THREE.Object3D | null,
      thumb02L: null as THREE.Object3D | null,
      rightUpperArm: null as THREE.Object3D | null,
      rightForearm: null as THREE.Object3D | null,
      rightHand: null as THREE.Object3D | null,
      thumb01R: null as THREE.Object3D | null,
      index01R: null as THREE.Object3D | null,
      middle01R: null as THREE.Object3D | null
    };
    const entries: RestBoneEntry[] = [];
    const sleeves: THREE.Mesh[] = [];

    clone.traverse((obj) => {
      obj.frustumCulled = false;

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const keepVisible = VISIBLE_ARM_MESHES.has(mesh.name);
        mesh.visible = keepVisible;
        mesh.castShadow = false;
        mesh.receiveShadow = keepVisible;
        mesh.frustumCulled = false;
        // Never block Card3D hover, click, or drag raycasts with first-person forearms
        mesh.raycast = NOOP_RAYCAST;

        if (keepVisible) {
          if (mesh.name === "Zorro_Sleeves") {
            sleeves.push(mesh);
          }

          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (let i = 0; i < materials.length; i++) {
            const mat = materials[i];
            if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const std = mat as THREE.MeshStandardMaterial;
              if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
              if (std.normalMap) std.normalMap.colorSpace = THREE.NoColorSpace;
              if (std.roughnessMap) std.roughnessMap.colorSpace = THREE.NoColorSpace;
              if (std.metalnessMap) std.metalnessMap.colorSpace = THREE.NoColorSpace;
              if (std.aoMap) {
                std.aoMap.colorSpace = THREE.NoColorSpace;
                std.aoMapIntensity = 1.0;
              }
              std.needsUpdate = true;
            }
          }
        }
      }

      if ((obj as THREE.Bone).isBone) {
        entries.push({ bone: obj, postMixer: obj.quaternion.clone() });
        const norm = normalizeBoneName(obj.name);
        if (norm === "upperarml" || norm === "leftarm") rig.leftUpperArm = obj;
        else if (norm === "forearml" || norm === "leftforearm") rig.leftForearm = obj;
        else if (norm === "handl" || norm === "lefthand") rig.leftHand = obj;
        else if (norm === "thumb01l") rig.thumb01L = obj;
        else if (norm === "thumb02l") rig.thumb02L = obj;
        else if (norm === "upperarmr" || norm === "rightarm") rig.rightUpperArm = obj;
        else if (norm === "forearmr" || norm === "rightforearm") rig.rightForearm = obj;
        else if (norm === "handr" || norm === "righthand") rig.rightHand = obj;
        else if (norm === "thumb01r") rig.thumb01R = obj;
        else if (norm === "index01r") rig.index01R = obj;
        else if (norm === "middle01r") rig.middle01R = obj;
      }
    });

    clone.updateMatrixWorld(true);
    return {
      clonedArms: clone,
      armRig: rig,
      restEntries: entries,
      sleeveMeshes: sleeves
    };
  }, [scene]);

  const normalizedClips = useMemo(() => animations.map(normalizeClipStartZero), [animations]);
  // Direct AnimationMixer avoids drei useAnimations StrictMode uncache bugs; keeps Sitting finger curl active.
  const mixer = useMemo(() => new THREE.AnimationMixer(clonedArms), [clonedArms]);

  // Create trimmed sleeve geometries inside useLayoutEffect so React StrictMode mount/unmount stays symmetrical.
  useLayoutEffect(() => {
    const swaps: Array<{ mesh: THREE.Mesh; original: THREE.BufferGeometry; trimmed: THREE.BufferGeometry }> = [];
    for (let i = 0; i < sleeveMeshes.length; i++) {
      const mesh = sleeveMeshes[i];
      if (!mesh.geometry) continue;
      const original = mesh.geometry;
      const trimmed = trimSleeveToForearmCuff(original);
      mesh.geometry = trimmed;
      swaps.push({ mesh, original, trimmed });
    }
    return () => {
      for (let i = 0; i < swaps.length; i++) {
        swaps[i].mesh.geometry = swaps[i].original;
        swaps[i].trimmed.dispose();
      }
    };
  }, [sleeveMeshes]);

  useLayoutEffect(() => {
    const sittingClip =
      normalizedClips.find((clip) => clip.name === "Sitting") || normalizedClips[0] || null;
    let sittingAction: THREE.AnimationAction | null = null;

    if (sittingClip) {
      sittingAction = mixer.clipAction(sittingClip, clonedArms);
      sittingAction
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveTimeScale(0.95)
        .setEffectiveWeight(1.0)
        .play();
      mixer.update(0);

      for (let i = 0; i < restEntries.length; i++) {
        restEntries[i].postMixer.copy(restEntries[i].bone.quaternion);
      }
    }

    return () => {
      sittingAction?.stop();
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedArms);
    };
  }, [normalizedClips, clonedArms, mixer, restEntries]);

  useEffect(() => {
    if (!thrownCardGroupRef.current) return;
    thrownCardGroupRef.current.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.raycast = NOOP_RAYCAST;
      }
    });
  }, [carriedCard]);

  useEffect(() => {
    if (!localPlayerId) return;

    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.callerPlayerId === localPlayerId) {
        callGestureDurationRef.current = 900;
        callGestureUntilRef.current = performance.now() + 900;
      }
    });

    const unsubEnvido = presentationBus.on("ENVIDO_CALLED", (data) => {
      if (data.callerPlayerId === localPlayerId) {
        callGestureDurationRef.current = 800;
        callGestureUntilRef.current = performance.now() + 800;
      }
    });

    return () => {
      unsubTruco();
      unsubEnvido();
    };
  }, [localPlayerId]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const now = performance.now();

    // Sync carried <Card3D> visual ONLY once when a new click-throw begins
    if (localCardThrowState.active && localCardThrowState.cardId !== activeCarriedIdRef.current) {
      activeCarriedIdRef.current = localCardThrowState.cardId;
      setCarriedCard(localCardThrowState.card);
    } else if (!localCardThrowState.active && activeCarriedIdRef.current !== "") {
      activeCarriedIdRef.current = "";
    }

    // 1. Restore pre-additive AnimationMixer pose -> advance mixer -> snapshot clean pose (0 T-pose flashes)
    for (let i = 0; i < restEntries.length; i++) {
      restEntries[i].bone.quaternion.copy(restEntries[i].postMixer);
    }
    mixer.update(dt);
    for (let i = 0; i < restEntries.length; i++) {
      restEntries[i].postMixer.copy(restEntries[i].bone.quaternion);
    }

    cardHoldSmoothRef.current = THREE.MathUtils.lerp(
      cardHoldSmoothRef.current,
      cardCount > 0 ? 1 : 0,
      1 - Math.exp(-7 * dt)
    );
    turnSmoothRef.current = THREE.MathUtils.lerp(
      turnSmoothRef.current,
      isMyTurn ? 1 : 0,
      1 - Math.exp(-5 * dt)
    );

    const lookDownBoost = currentLook.row === 2 && currentLook.col === 1 ? 1 : 0;
    const callDur = callGestureDurationRef.current || 900;
    const callRemaining = callGestureUntilRef.current - now;
    const callEnv =
      callRemaining > 0 ? Math.sin(((callDur - Math.min(callDur, callRemaining)) / callDur) * Math.PI) : 0;

    // Lock South FP rig strictly to LocalPlayerHand world anchor so left hand & card fan breathe together 1:1
    if (rigRootRef.current) {
      const targetRootX = localHandInteractionState.anchorX + 0.032;
      const targetRootY = localHandInteractionState.anchorY - 0.942 + lookDownBoost * 0.008;
      const targetRootZ = localHandInteractionState.anchorZ + 0.343 - (1 - cardHoldSmoothRef.current) * 0.015;
      const rootAlpha = 1 - Math.exp(-18 * dt);
      rigRootRef.current.position.x = THREE.MathUtils.lerp(rigRootRef.current.position.x, targetRootX, rootAlpha);
      rigRootRef.current.position.y = THREE.MathUtils.lerp(rigRootRef.current.position.y, targetRootY, rootAlpha);
      rigRootRef.current.position.z = THREE.MathUtils.lerp(rigRootRef.current.position.z, targetRootZ, rootAlpha);
    }

    // Left fox hand cradles and pinches the converged base of the 3-card fan tightly
    const hold = cardHoldSmoothRef.current;
    const idleLeftSway = reduceEffects ? 0 : Math.sin(t * 1.35) * 0.008;
    const leftArmX = -0.025 * hold - 0.16 * (1 - hold) + idleLeftSway;
    const leftForearmY = -0.04 * hold;
    const leftHandPitch = 0.05 * hold;

    applyFPArmOffset(armRig.leftUpperArm, leftArmX * 0.55, 0, -leftArmX);
    applyFPArmOffset(armRig.leftForearm, 0, leftForearmY, 0);
    applyFPArmOffset(armRig.leftHand, leftHandPitch, 0, 0);
    applyFPArmOffset(armRig.thumb01L, -0.14 * hold, 0, 0.06 * hold);
    applyFPArmOffset(armRig.thumb02L, -0.10 * hold, 0, 0);

    // Compute 3-stage right-hand target pose & carried card trajectory
    const idleTap = reduceEffects ? 0 : Math.sin(t * 2.1) * 0.012;
    let targetArmX = 0.11 + turnSmoothRef.current * 0.04 + callEnv * 0.10 + idleTap;
    let targetArmZ = -0.08 - callEnv * 0.08;
    let targetForearmX = 0.25 + turnSmoothRef.current * 0.04 + callEnv * 0.14;
    let targetHandPitch = 0.06 + callEnv * 0.08;
    let targetPinch = 0;

    if (localCardThrowState.active) {
      if (now >= localCardThrowState.finishAt || reduceEffects) {
        localCardThrowState.active = false;
        if (thrownCardGroupRef.current) thrownCardGroupRef.current.visible = false;
      } else if (now < localCardThrowState.grabAt) {
        // Stage 1 (0..95ms): Right hand darts swiftly onto clicked card edge
        const p = smootherstep01((now - localCardThrowState.startAt) / 95);
        const reachDx = clamp(localCardThrowState.startX - 0.14, -0.20, 0.04);
        const reachDy = clamp(localCardThrowState.startY - 0.16, -0.04, 0.14);
        targetArmX = 0.14 + (reachDy * 0.65 + 0.08) * p;
        targetArmZ = -0.10 + reachDx * 1.15 * p;
        targetForearmX = 0.28 + (reachDy * 0.75 + 0.12) * p;
        targetHandPitch = 0.04 - 0.08 * p;
        targetPinch = p * 0.9;

        if (thrownCardGroupRef.current) {
          thrownCardGroupRef.current.visible = true;
          thrownCardGroupRef.current.position.set(
            localCardThrowState.startX,
            localCardThrowState.startY,
            localCardThrowState.startZ
          );
          thrownCardGroupRef.current.rotation.set(-0.24, 0, localCardThrowState.startRotZ);
        }
      } else if (now < localCardThrowState.releaseAt) {
        // Stage 2 (95..225ms): Pinched right hand carries & whips the card toward table center
        const p = smootherstep01((now - localCardThrowState.grabAt) / 130);
        const cx = THREE.MathUtils.lerp(localCardThrowState.startX, localCardThrowState.releaseX, p);
        const cy =
          THREE.MathUtils.lerp(localCardThrowState.startY, localCardThrowState.releaseY, p) +
          Math.sin(p * Math.PI) * 0.036;
        const cz = THREE.MathUtils.lerp(localCardThrowState.startZ, localCardThrowState.releaseZ, p);

        if (thrownCardGroupRef.current) {
          thrownCardGroupRef.current.visible = true;
          thrownCardGroupRef.current.position.set(cx, cy, cz);
          thrownCardGroupRef.current.rotation.set(
            THREE.MathUtils.lerp(-0.24, -1.12, p),
            0,
            THREE.MathUtils.lerp(localCardThrowState.startRotZ, 0.08, p)
          );
        }

        const reachDx = clamp(cx - 0.14, -0.20, 0.04);
        targetArmX = 0.24 + p * 0.12;
        targetArmZ = -0.10 + reachDx * 1.1;
        targetForearmX = 0.42 + p * 0.18;
        targetHandPitch = -0.04 - p * 0.22;
        targetPinch = 1.0;
      } else {
        // Stage 3 (225..480ms): Release flick! AnimatedTrickCard takes over from releaseAt
        if (thrownCardGroupRef.current) {
          thrownCardGroupRef.current.visible = false;
        }
        const p = smootherstep01((now - localCardThrowState.releaseAt) / 255);
        const snap = Math.sin(p * Math.PI);
        targetArmX = THREE.MathUtils.lerp(0.32, 0.12, p);
        targetArmZ = THREE.MathUtils.lerp(-0.22, -0.08, p);
        targetForearmX = THREE.MathUtils.lerp(0.56, 0.25, p);
        targetHandPitch = THREE.MathUtils.lerp(-0.26, 0.06, p) - 0.16 * snap;
        targetPinch = Math.max(0, 1 - p * 2.4);
      }
    } else {
      if (thrownCardGroupRef.current) {
        thrownCardGroupRef.current.visible = false;
      }
      if (localHandInteractionState.isDragging) {
        const dragDx = clamp(localHandInteractionState.dragWorldX - 0.14, -0.22, 0.05);
        targetArmX = 0.24;
        targetArmZ = -0.10 + dragDx * 1.05;
        targetForearmX = 0.44;
        targetHandPitch = -0.06;
        targetPinch = 0.85;
      } else if (localHandInteractionState.hoveredIndex >= 0) {
        const hoverDx = clamp(localHandInteractionState.hoverWorldX - 0.14, -0.20, 0.04);
        const hoverDy = clamp(localHandInteractionState.hoverWorldY - 0.16, -0.04, 0.12);
        targetArmX = 0.16 + hoverDy * 0.55;
        targetArmZ = -0.10 + hoverDx * 0.85;
        targetForearmX = 0.31 + hoverDy * 0.65;
        targetHandPitch = 0.02;
        targetPinch = 0.35;
      }
    }

    const rate = localCardThrowState.active || localHandInteractionState.isDragging ? 22 : 11;
    const damp = 1 - Math.exp(-rate * dt);
    const s = rightPoseSmoothRef.current;
    s.armX = THREE.MathUtils.lerp(s.armX, targetArmX, damp);
    s.armZ = THREE.MathUtils.lerp(s.armZ, targetArmZ, damp);
    s.forearmX = THREE.MathUtils.lerp(s.forearmX, targetForearmX, damp);
    s.handPitch = THREE.MathUtils.lerp(s.handPitch, targetHandPitch, damp);
    s.pinch = THREE.MathUtils.lerp(s.pinch, targetPinch, damp);

    applyFPArmOffset(armRig.rightUpperArm, s.armZ, 0, s.armX);
    applyFPArmOffset(armRig.rightForearm, s.forearmX, 0, -s.armZ * 0.35);
    applyFPArmOffset(armRig.rightHand, s.handPitch, 0, 0);
    applyFPArmOffset(armRig.thumb01R, -0.16 * s.pinch, 0, -0.08 * s.pinch);
    applyFPArmOffset(armRig.index01R, -0.18 * s.pinch, 0, 0);
    applyFPArmOffset(armRig.middle01R, -0.12 * s.pinch, 0, 0);
  });

  return (
    <group>
      <group ref={rigRootRef} position={[0.004, -0.724, 0.948]} rotation={[0, Math.PI, 0]}>
        <primitive object={clonedArms} />
      </group>

      {/* Carried card during 3-stage click grab-and-throw (before PlayedCards table flight handoff) */}
      <group ref={thrownCardGroupRef} visible={false}>
        {carriedCard && (
          <Card3D
            card={carriedCard}
            scale={0.82}
            isPlayable={false}
            suppressInternalHover={true}
            disableMountDrop={true}
          />
        )}
      </group>
    </group>
  );
};
