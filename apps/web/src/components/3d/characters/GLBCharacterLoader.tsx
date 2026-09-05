"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { SignalType, Suit } from "@liars-truco/shared";
import { Card3D } from "../Card3D";
import { CharacterType, HumanoidCharacter } from "./HumanoidCharacter";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

import { CharacterAnimationController, CharacterMotionState, SkeletonRigRefs } from "./CharacterAnimationController";
import { presentationBus } from "../../../presentation/presentation-bus";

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

// Inner component attempting to load and render the real GLB file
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
}> = ({ modelUrl, look, cardCount, isCurrentTurn, activeSignal, position, rotation, playerId, seat, teamId }) => {
  const { scene, animations } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);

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

  const animController = useMemo(() => new CharacterAnimationController(), []);
  const { actions, names } = useAnimations(animations, groupRef);

  useEffect(() => {
    if (actions && names.length > 0) {
      const idleAction = actions["00-IDLE"] || actions["Idle"] || actions[names[0]];
      if (idleAction) {
        idleAction.reset().fadeIn(0.4).play();
      }
    }
  }, [actions, names]);

  const normalizedScene = useMemo(() => {
    const clone = skeletonClone(scene);

    // Reset rig refs
    rigRefs.current = {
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

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      const n = obj.name.toLowerCase();
      if (!rigRefs.current.head && (n.includes("head") || n.includes("cabeza") || n === "neck")) rigRefs.current.head = obj;
      if (!rigRefs.current.chest && (n.includes("chest") || n.includes("spine") || n.includes("torso"))) rigRefs.current.chest = obj;
      if (n.includes("upper_arm.l") || n.includes("leftarm")) rigRefs.current.leftUpperArm = obj;
      if (n.includes("upper_arm.r") || n.includes("rightarm")) rigRefs.current.rightUpperArm = obj;
      if (n.includes("lower_arm.l") || n.includes("leftforearm")) rigRefs.current.leftForearm = obj;
      if (n.includes("lower_arm.r") || n.includes("rightforearm")) rigRefs.current.rightForearm = obj;
      if (n.includes("upper_leg.l") || n.includes("leftupleg")) rigRefs.current.leftUpperLeg = obj;
      if (n.includes("upper_leg.r") || n.includes("rightupleg")) rigRefs.current.rightUpperLeg = obj;
      if (n.includes("lower_leg.l") || n.includes("leftleg")) rigRefs.current.leftLowerLeg = obj;
      if (n.includes("lower_leg.r") || n.includes("rightleg")) rigRefs.current.rightLowerLeg = obj;
    });

    // Auto-normalize bounding box so any GLB fits our seat perfectly
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const targetHeight = 1.9; // seated / table human height
    const rawHeight = size.y > 0.05 ? size.y : 1;
    const scaleFactor = targetHeight / rawHeight;

    clone.scale.setScalar(scaleFactor);

    // Center X & Z, place base at Y = 0
    const center = box.getCenter(new THREE.Vector3());
    clone.position.x = -center.x * scaleFactor;
    clone.position.y = -box.min.y * scaleFactor;
    clone.position.z = -center.z * scaleFactor;

    return clone;
  }, [scene]);

  const prevCardCountRef = useRef(cardCount);

  // React to presentation bus events (Turns, card drops, Truco calls, Round outcomes)
  useEffect(() => {
    const unsubCard = presentationBus.on("CARD_PLAYED", (data) => {
      if (data.playerId === playerId) {
        const isHighTrump =
          (data.card.suit === Suit.ESPADA && (data.card.value === 1 || data.card.value === 7)) ||
          (data.card.suit === Suit.BASTO && data.card.value === 1) ||
          (data.card.suit === Suit.ORO && data.card.value === 7);
        animController.triggerState(
          isHighTrump ? CharacterMotionState.PLAY_CARD_SLAM : CharacterMotionState.PLAY_CARD_FORWARD,
          750
        );
      } else {
        // Procedurally glance down at the card played on the table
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
      } else {
        animController.lookAtOpponent(0, 1400);
      }
    });

    const unsubTurn = presentationBus.on("TURN_CHANGED", (data) => {
      if (data.currentTurnPlayerId === playerId) {
        animController.triggerState(CharacterMotionState.THINKING_CHIN, 1600);
      }
    });

    const unsubRound = presentationBus.on("ROUND_OUTCOME", (data) => {
      if (teamId && data.winnerTeamId === teamId) {
        animController.triggerState(CharacterMotionState.WIN_CELEBRATE, 2200);
      } else if (teamId && data.winnerTeamId !== "TIE") {
        animController.triggerState(CharacterMotionState.LOSE_DISAPPOINT, 2000);
      }
    });

    return () => {
      unsubCard();
      unsubTruco();
      unsubTurn();
      unsubRound();
    };
  }, [playerId, teamId, animController]);

  useEffect(() => {
    if (isCurrentTurn) {
      animController.triggerState(CharacterMotionState.THINKING_CHIN, 1200);
    }
  }, [isCurrentTurn, animController]);

  // Priority 1 executes after AnimationMixer to apply sitting kinematic bends over idle
  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Turn nod
    if (isCurrentTurn && groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 4) * 0.02;
    }

    // Update 20-motion skeletal kinematics controller
    animController.update(t, rigRefs.current, look, activeSignal, cardCount);
  }, 1);

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <primitive object={normalizedScene} />

      {/* Cards in Hand */}
      {cardCount > 0 && (
        <group position={[0, 0.45, 0.75]} rotation={[0.3, 0, 0]}>
          {Array.from({ length: cardCount }).map((_, cIdx) => {
            const center = (cardCount - 1) / 2;
            const offset = cIdx - center;
            const cardX = offset * 0.18;
            const cardZ = -Math.abs(offset) * 0.03;
            const rotZ = -offset * 0.12;

            return (
              <group key={cIdx} position={[cardX, 0, cardZ]} rotation={[0, 0, rotZ]} scale={[0.38, 0.38, 0.38]}>
                <Card3D position={[0, 0, 0]} rotation={[0, 0, 0]} isFaceDown={true} isPlayable={false} />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
};

// Error Boundary / Fallback Wrapper
class GLBErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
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
  const [modelAvailable, setModelAvailable] = useState<boolean | null>(null);

  // Pre-flight check to verify if the GLB file exists on the server before useGLTF tries to load it
  useEffect(() => {
    let isMounted = true;
    fetch(candidateUrl, { method: "HEAD" })
      .then((res) => {
        if (!isMounted) return;
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && !contentType.includes("text/html")) {
          setModelAvailable(true);
        } else {
          setModelAvailable(false);
        }
      })
      .catch(() => {
        if (isMounted) setModelAvailable(false);
      });

    return () => {
      isMounted = false;
    };
  }, [candidateUrl]);

  // Fallback to our procedural high-fidelity humanoid rig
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

  // If model is not available or still verifying, render the procedural fallback directly
  if (modelAvailable !== true) {
    return fallback;
  }

  return (
    <GLBErrorBoundary fallback={fallback}>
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
