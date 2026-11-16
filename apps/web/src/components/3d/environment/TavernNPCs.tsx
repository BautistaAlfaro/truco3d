"use client";

import React, { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { presentationBus } from "../../../presentation/presentation-bus";

type NPCState = "IDLE" | "DRINKING" | "TALKING" | "LAUGHING" | "LOOKING";

interface NPCData {
  id: string;
  position: [number, number, number];
  rotationY: number;
  outfitColor: string;
  skinColor: string;
  hatType: "none" | "boina" | "fedora";
}

const NPCS: NPCData[] = [
  // Patron 1: Sitting on bar stool left
  {
    id: "patron_bar_1",
    position: [-1.4, -0.68, -6.2],
    rotationY: 0.1,
    outfitColor: "#1e293b",
    skinColor: "#f5d0b0",
    hatType: "boina"
  },
  // Patron 2: Sitting on bar stool right
  {
    id: "patron_bar_2",
    position: [1.4, -0.68, -6.2],
    rotationY: -0.2,
    outfitColor: "#3e2723",
    skinColor: "#fed7aa",
    hatType: "fedora"
  },
  // Patron 3: Left bistro table corner
  {
    id: "patron_bistro_left",
    position: [-6.4, -1.8, -2.5],
    rotationY: 1.4,
    outfitColor: "#1f2937",
    skinColor: "#f5d0b0",
    hatType: "none"
  },
  // Patron 4: Right bistro table corner
  {
    id: "patron_bistro_right",
    position: [6.4, -1.8, -2.5],
    rotationY: -1.3,
    outfitColor: "#365314",
    skinColor: "#ffedd5",
    hatType: "boina"
  }
];

const SingleNPC: React.FC<{ data: NPCData }> = ({ data }) => {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);

  const stateRef = useRef<NPCState>("IDLE");
  const stateTimerRef = useRef<number>(performance.now() + Math.random() * 4000);
  const isLookingAtTableRef = useRef<boolean>(false);
  const lookAtTableUntilRef = useRef<number>(0);

  // Presentation event listener: when Truco is shouted, patrons turn heads to look at the table!
  useEffect(() => {
    const unsub = presentationBus.on("TRUCO_CALLED", () => {
      isLookingAtTableRef.current = true;
      lookAtTableUntilRef.current = performance.now() + 3500;
    });
    return () => unsub();
  }, []);

  useFrame((state, delta) => {
    const now = performance.now();
    const t = state.clock.getElapsedTime();

    // Check reaction to table Truco challenge
    if (isLookingAtTableRef.current && now > lookAtTableUntilRef.current) {
      isLookingAtTableRef.current = false;
    }

    // Stochastic state transitions
    if (!isLookingAtTableRef.current && now > stateTimerRef.current) {
      const rand = Math.random();
      if (rand < 0.60) {
        stateRef.current = "IDLE";
        stateTimerRef.current = now + 4000 + Math.random() * 4000;
      } else if (rand < 0.78) {
        stateRef.current = "DRINKING";
        stateTimerRef.current = now + 2400;
      } else if (rand < 0.90) {
        stateRef.current = "TALKING";
        stateTimerRef.current = now + 3200;
      } else if (rand < 0.96) {
        stateRef.current = "LAUGHING";
        stateTimerRef.current = now + 2000;
      } else {
        stateRef.current = "LOOKING";
        stateTimerRef.current = now + 3000;
      }
    }

    const currentState = isLookingAtTableRef.current ? "LOOKING" : stateRef.current;

    // Torso breathing & micro-sway
    if (torsoRef.current) {
      let sway = Math.sin(t * 1.5 + data.position[0]) * 0.015;
      if (currentState === "LAUGHING") {
        sway += Math.sin(t * 12) * 0.035; // Rapid chuckling heave
      }
      torsoRef.current.position.y = sway;
    }

    // Head rotation
    if (headRef.current) {
      let targetYaw = 0;
      let targetPitch = 0;

      if (isLookingAtTableRef.current) {
        // Calculate angle towards center table [0, 0, 0]
        const dx = 0 - data.position[0];
        const dz = 0 - data.position[2];
        const worldAngle = Math.atan2(dx, dz);
        targetYaw = worldAngle - data.rotationY;
        targetPitch = -0.05;
      } else {
        switch (currentState) {
          case "IDLE":
            targetYaw = Math.sin(t * 0.6 + data.position[0]) * 0.12;
            targetPitch = Math.sin(t * 0.8) * 0.04;
            break;
          case "DRINKING":
            targetPitch = -0.22; // Tilt head back to sip
            break;
          case "TALKING":
            targetYaw = Math.sin(t * 3.5) * 0.18;
            targetPitch = Math.cos(t * 4.0) * 0.08;
            break;
          case "LAUGHING":
            targetPitch = -0.18 + Math.sin(t * 10) * 0.05;
            targetYaw = Math.sin(t * 6) * 0.08;
            break;
          case "LOOKING":
            targetYaw = Math.sin(t * 0.4) * 0.35;
            break;
        }
      }

      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetYaw, delta * 3.5);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetPitch, delta * 3.5);
    }

    // Arm gesture (Drinking / Gesturing)
    if (armRef.current) {
      let targetArmPitch = 0;
      if (currentState === "DRINKING") {
        targetArmPitch = -1.35; // Raise glass to mouth
      } else if (currentState === "TALKING") {
        targetArmPitch = -0.45 + Math.sin(t * 3) * 0.15;
      }
      armRef.current.rotation.x = THREE.MathUtils.lerp(armRef.current.rotation.x, targetArmPitch, delta * 4.0);
    }
  });

  return (
    <group ref={groupRef} position={data.position} rotation={[0, data.rotationY, 0]}>
      {/* Torso */}
      <group ref={torsoRef}>
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[0.55, 0.65, 0.35]} />
          <meshStandardMaterial color={data.outfitColor} roughness={0.8} />
        </mesh>

        {/* Head & Neck */}
        <group ref={headRef} position={[0, 1.25, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.18, 14, 14]} />
            <meshStandardMaterial color={data.skinColor} roughness={0.7} />
          </mesh>

          {/* Hat Option: Boina Criolla */}
          {data.hatType === "boina" && (
            <mesh position={[0, 0.14, -0.02]} rotation={[-0.15, 0, 0.1]}>
              <cylinderGeometry args={[0.24, 0.2, 0.08, 16]} />
              <meshStandardMaterial color="#171717" roughness={0.9} />
            </mesh>
          )}

          {/* Hat Option: Fedora */}
          {data.hatType === "fedora" && (
            <group position={[0, 0.16, 0]} rotation={[-0.08, 0, 0]}>
              <mesh position={[0, 0, 0]}>
                <cylinderGeometry args={[0.16, 0.18, 0.14, 16]} />
                <meshStandardMaterial color="#2d1a10" roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.06, 0]}>
                <cylinderGeometry args={[0.28, 0.28, 0.02, 16]} />
                <meshStandardMaterial color="#2d1a10" roughness={0.8} />
              </mesh>
            </group>
          )}
        </group>

        {/* Articulated Right Arm with Glass */}
        <group ref={armRef} position={[0.32, 0.95, 0]}>
          <mesh position={[0, -0.22, 0.1]}>
            <boxGeometry args={[0.12, 0.42, 0.12]} />
            <meshStandardMaterial color={data.outfitColor} roughness={0.8} />
          </mesh>
          {/* Glass Held in Hand */}
          <mesh position={[0, -0.42, 0.15]}>
            <cylinderGeometry args={[0.04, 0.035, 0.1, 10]} />
            <meshStandardMaterial color="#ca8a04" transparent opacity={0.7} roughness={0.2} />
          </mesh>
        </group>

        {/* Left Resting Arm */}
        <mesh position={[-0.32, 0.72, 0.1]}>
          <boxGeometry args={[0.12, 0.42, 0.12]} />
          <meshStandardMaterial color={data.outfitColor} roughness={0.8} />
        </mesh>

        {/* Seated Legs */}
        <mesh position={[-0.15, 0.32, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.16, 0.45, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.85} />
        </mesh>
        <mesh position={[0.15, 0.32, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.16, 0.45, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};

export const TavernNPCs: React.FC = () => {
  return (
    <group name="TavernBackgroundPatrons">
      {NPCS.map((npc) => (
        <SingleNPC key={npc.id} data={npc} />
      ))}
    </group>
  );
};
