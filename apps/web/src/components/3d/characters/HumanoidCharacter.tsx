"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SignalType } from "@liars-truco/shared";
import { Card3D } from "../Card3D";

import { CHARACTER_REGISTRY } from "../../../config/character-registry";

export type CharacterType = "goku" | "mario" | "beerus" | "frieza" | "freezer" | string;

interface HumanoidCharacterProps {
  character: CharacterType;
  displayName: string;
  isCurrentTurn: boolean;
  activeSignal: SignalType | null;
  look: { row: number; col: number } | null;
  cardCount: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export const HumanoidCharacter: React.FC<HumanoidCharacterProps> = ({
  character,
  displayName,
  isCurrentTurn,
  activeSignal,
  look,
  cardCount,
  position = [0, 0, 0],
  rotation = [0, 0, 0]
}) => {
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftEyebrowRef = useRef<THREE.Mesh>(null);
  const rightEyebrowRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const chestRef = useRef<THREE.Group>(null);

  // Per-frame animation: 3x3 Gaze tracking, idle breathing, and facial Truco señas
  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Idle breathing on chest
    if (chestRef.current) {
      chestRef.current.position.y = Math.sin(t * 1.8) * 0.02;
    }

    // Head Gaze Lerp (Pitch & Yaw tracking matrix)
    if (headRef.current) {
      const targetLookRow = look ? look.row : 1;
      const targetLookCol = look ? look.col : 1;

      // Yaw: left / right
      const targetYaw = (targetLookCol - 1) * -0.38 + Math.sin(t * 0.7) * 0.02;
      // Pitch: looking down at own cards vs looking across
      const targetPitch = (targetLookRow - 1) * 0.28;

      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetYaw, 0.12);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetPitch, 0.12);

      // Turn indicator subtle nod
      if (isCurrentTurn) {
        headRef.current.position.y = 0.88 + Math.sin(t * 4) * 0.03;
      } else {
        headRef.current.position.y = 0.88;
      }
    }

    // Facial Seña: EYEBROWS (Raise both eyebrows)
    if (leftEyebrowRef.current && rightEyebrowRef.current) {
      const isEyebrows = activeSignal === SignalType.EYEBROWS;
      const targetY = isEyebrows ? 0.38 : 0.30;
      leftEyebrowRef.current.position.y = THREE.MathUtils.lerp(leftEyebrowRef.current.position.y, targetY, 0.25);
      rightEyebrowRef.current.position.y = THREE.MathUtils.lerp(rightEyebrowRef.current.position.y, targetY, 0.25);
    }

    // Facial Seña: WINK (Squint / close left eye)
    if (leftEyeRef.current && rightEyeRef.current) {
      const isWinking = activeSignal === SignalType.WINK;
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(leftEyeRef.current.scale.y, isWinking ? 0.08 : 1.0, 0.3);
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(rightEyeRef.current.scale.y, 1.0, 0.2);
    }

    // Facial Señas: MOUTH_LEFT, MOUTH_RIGHT, KISS (Pursed trompita)
    if (mouthRef.current) {
      let targetX = 0;
      let targetScaleX = 1.0;
      let targetScaleY = 1.0;

      if (activeSignal === SignalType.MOUTH_LEFT) {
        targetX = -0.16;
      } else if (activeSignal === SignalType.MOUTH_RIGHT) {
        targetX = 0.16;
      } else if (activeSignal === SignalType.KISS) {
        targetScaleX = 0.35;
        targetScaleY = 1.6;
      }

      mouthRef.current.position.x = THREE.MathUtils.lerp(mouthRef.current.position.x, targetX, 0.3);
      mouthRef.current.scale.x = THREE.MathUtils.lerp(mouthRef.current.scale.x, targetScaleX, 0.3);
      mouthRef.current.scale.y = THREE.MathUtils.lerp(mouthRef.current.scale.y, targetScaleY, 0.3);
    }
  });

  // Color & material palettes per character
  const isGoku = character === "goku";
  const isMario = character === "mario";
  const isBeerus = character === "beerus";
  const isFrieza = character === "frieza" || character === "freezer";

  const regChar = CHARACTER_REGISTRY.find((c) => c.id === character);
  const regColor = regChar ? regChar.color : "#3b82f6";

  const skinColor = isGoku
    ? "#f5d0b0"
    : isMario
    ? "#ffdab9"
    : isBeerus
    ? "#a855f7" // Lavender purple
    : "#f8fafc"; // White bio-armor

  const eyeColor = isBeerus ? "#facc15" : isFrieza ? "#be123c" : "#1e293b";
  const eyebrowColor = isBeerus ? "#7e22ce" : isMario ? "#451a03" : "#0f172a";

  return (
    <group position={position} rotation={rotation}>
      <group position={[0, 0.48, 0]} scale={[0.48, 0.48, 0.48]}>
      {/* Name Tag Pill */}
      <group position={[0, 2.35, 0]}>
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[1.5, 0.32]} />
          <meshBasicMaterial color="#020617" transparent opacity={0.75} />
        </mesh>
      </group>

      {/* Turn Halo */}
      {isCurrentTurn && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, 1.4, 32]} />
          <meshBasicMaterial color="#3b82f6" />
        </mesh>
      )}

      {/* Main Articulated Torso */}
      <group ref={chestRef} position={[0, 0.2, 0]}>
        {/* Chest / Torso Mesh */}
        <mesh castShadow position={[0, 0.15, 0]}>
          <boxGeometry args={[0.95, 0.85, 0.65]} />
          <meshStandardMaterial
            color={
              isGoku
                ? "#ea580c" // Orange Gi
                : isMario
                ? "#dc2626" // Red shirt
                : isBeerus
                ? "#1e1b4b" // Egyptian dark sash
                : isFrieza
                ? "#ffffff" // White bio-armor
                : regColor
            }
            roughness={0.7}
          />
        </mesh>

        {/* Character Chest Inserts & Emblems */}
        {isGoku && (
          <>
            {/* Navy Undershirt V-Neck */}
            <mesh position={[0, 0.35, 0.33]}>
              <boxGeometry args={[0.42, 0.35, 0.05]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.8} />
            </mesh>
            {/* Blue Belt / Sash */}
            <mesh position={[0, -0.22, 0]}>
              <boxGeometry args={[0.98, 0.18, 0.68]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.8} />
            </mesh>
          </>
        )}

        {isMario && (
          <>
            {/* Blue Denim Overalls bib */}
            <mesh position={[0, 0.05, 0.33]}>
              <boxGeometry args={[0.7, 0.55, 0.05]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.7} />
            </mesh>
            {/* Yellow Overalls Buttons */}
            <mesh position={[-0.22, 0.22, 0.36]}>
              <cylinderGeometry args={[0.04, 0.04, 0.02, 12]} />
              <meshStandardMaterial color="#eab308" metalness={0.4} />
            </mesh>
            <mesh position={[0.22, 0.22, 0.36]}>
              <cylinderGeometry args={[0.04, 0.04, 0.02, 12]} />
              <meshStandardMaterial color="#eab308" metalness={0.4} />
            </mesh>
          </>
        )}

        {isBeerus && (
          <>
            {/* Egyptian God Circular Collar Plate */}
            <mesh position={[0, 0.52, 0.05]} rotation={[0.2, 0, 0]}>
              <torusGeometry args={[0.48, 0.08, 16, 32]} />
              <meshStandardMaterial color="#eab308" metalness={0.7} roughness={0.3} />
            </mesh>
            {/* Torso blue/black sash */}
            <mesh position={[0, -0.15, 0.34]}>
              <boxGeometry args={[0.4, 0.45, 0.04]} />
              <meshStandardMaterial color="#0284c7" roughness={0.5} />
            </mesh>
          </>
        )}

        {isFrieza && (
          <>
            {/* Amethyst Purple Chest Gem */}
            <mesh position={[0, 0.18, 0.34]}>
              <boxGeometry args={[0.34, 0.38, 0.04]} />
              <meshStandardMaterial color="#581c87" metalness={0.5} roughness={0.2} />
            </mesh>
            {/* Bio-armor Shoulder Bulges */}
            <mesh position={[-0.6, 0.45, 0]}>
              <sphereGeometry args={[0.26, 16, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            <mesh position={[0.6, 0.45, 0]}>
              <sphereGeometry args={[0.26, 16, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            {/* Alien Tail resting on side */}
            <mesh position={[0.4, -0.4, -0.5]} rotation={[0.4, 0.6, 0]}>
              <cylinderGeometry args={[0.08, 0.14, 1.2, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
          </>
        )}

        {/* Arms & Forearms holding the cards */}
        {/* Left Arm */}
        <group position={[-0.58, 0.25, 0.15]} rotation={[0.7, 0.3, -0.2]}>
          <mesh position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.11, 0.12, 0.55, 12]} />
            <meshStandardMaterial color={isGoku ? "#ea580c" : isMario ? "#dc2626" : skinColor} />
          </mesh>
          {/* Forearm angled forward */}
          <group position={[0, -0.55, 0]} rotation={[-0.9, 0.4, 0]}>
            <mesh position={[0, -0.24, 0]}>
              <cylinderGeometry args={[0.1, 0.11, 0.48, 12]} />
              <meshStandardMaterial color={isGoku ? "#1d4ed8" : skinColor} />
            </mesh>
            {/* Left Hand gripping cards */}
            <mesh position={[0, -0.5, 0]}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
              <meshStandardMaterial color={isMario ? "#ffffff" : skinColor} />
            </mesh>
          </group>
        </group>

        {/* Right Arm */}
        <group position={[0.58, 0.25, 0.15]} rotation={[0.7, -0.3, 0.2]}>
          <mesh position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.11, 0.12, 0.55, 12]} />
            <meshStandardMaterial color={isGoku ? "#ea580c" : isMario ? "#dc2626" : skinColor} />
          </mesh>
          {/* Forearm angled forward */}
          <group position={[0, -0.55, 0]} rotation={[-0.9, -0.4, 0]}>
            <mesh position={[0, -0.24, 0]}>
              <cylinderGeometry args={[0.1, 0.11, 0.48, 12]} />
              <meshStandardMaterial color={isGoku ? "#1d4ed8" : skinColor} />
            </mesh>
            {/* Right Hand gripping cards */}
            <mesh position={[0, -0.5, 0]}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
              <meshStandardMaterial color={isMario ? "#ffffff" : skinColor} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Head and Facial Seña Rig */}
      <group ref={headRef} position={[0, 0.88, 0]}>
        {/* Head Base Mesh (Curved Anatomical Stylized Head) */}
        <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.38, 24, 24]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>

        {/* Eyes (Curved Stylized Sclera + Iris + Pupil) */}
        <group ref={leftEyeRef} position={[-0.14, 0.28, 0.32]}>
          <mesh>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <circleGeometry args={[0.042, 16]} />
            <meshBasicMaterial color={eyeColor} />
          </mesh>
          <mesh position={[0, 0, 0.052]}>
            <circleGeometry args={[0.02, 12]} />
            <meshBasicMaterial color="#09090b" />
          </mesh>
        </group>
        <group ref={rightEyeRef} position={[0.14, 0.28, 0.32]}>
          <mesh>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <circleGeometry args={[0.042, 16]} />
            <meshBasicMaterial color={eyeColor} />
          </mesh>
          <mesh position={[0, 0, 0.052]}>
            <circleGeometry args={[0.02, 12]} />
            <meshBasicMaterial color="#09090b" />
          </mesh>
        </group>

        {/* Eyebrows (Articulated for EYEBROWS seña) */}
        <mesh ref={leftEyebrowRef} position={[-0.15, 0.38, 0.34]} rotation={[0, 0, 0.1]}>
          <boxGeometry args={[0.14, 0.035, 0.03]} />
          <meshStandardMaterial color={eyebrowColor} roughness={0.8} />
        </mesh>
        <mesh ref={rightEyebrowRef} position={[0.15, 0.38, 0.34]} rotation={[0, 0, -0.1]}>
          <boxGeometry args={[0.14, 0.035, 0.03]} />
          <meshStandardMaterial color={eyebrowColor} roughness={0.8} />
        </mesh>

        {/* Mouth (Articulated for MOUTH_LEFT, MOUTH_RIGHT, KISS) */}
        <mesh ref={mouthRef} position={[0, 0.12, 0.34]}>
          <boxGeometry args={[0.14, 0.035, 0.03]} />
          <meshStandardMaterial color="#be123c" roughness={0.5} />
        </mesh>

        {/* CHARACTER SPECIFIC HEAD FEATURES */}

        {/* 1. GOKU: Legendary Spiky Black Hair */}
        {isGoku && (
          <group position={[0, 0.32, 0]}>
            {/* Center Crown Spike */}
            <mesh position={[0, 0.42, 0]} rotation={[0, 0, 0]}>
              <coneGeometry args={[0.26, 0.65, 5]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Top-Right Big Spike */}
            <mesh position={[0.28, 0.36, -0.05]} rotation={[0, 0, -0.45]}>
              <coneGeometry args={[0.24, 0.62, 5]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Top-Left Big Spike */}
            <mesh position={[-0.28, 0.36, -0.05]} rotation={[0, 0, 0.45]}>
              <coneGeometry args={[0.24, 0.62, 5]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Far Right Spike */}
            <mesh position={[0.42, 0.16, -0.08]} rotation={[0, 0, -0.9]}>
              <coneGeometry args={[0.2, 0.52, 5]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Far Left Spike */}
            <mesh position={[-0.42, 0.16, -0.08]} rotation={[0, 0, 0.9]}>
              <coneGeometry args={[0.2, 0.52, 5]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Bangs dropping over forehead */}
            <mesh position={[-0.14, 0.28, 0.32]} rotation={[0, 0, 0.3]}>
              <coneGeometry args={[0.1, 0.28, 4]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            <mesh position={[0.14, 0.28, 0.32]} rotation={[0, 0, -0.3]}>
              <coneGeometry args={[0.1, 0.28, 4]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
          </group>
        )}

        {/* 2. SUPER MARIO: Red Cap with Visor & Mustache */}
        {isMario && (
          <group>
            {/* Red Cap Dome */}
            <mesh position={[0, 0.62, 0]}>
              <sphereGeometry args={[0.44, 16, 16]} />
              <meshStandardMaterial color="#dc2626" roughness={0.6} />
            </mesh>
            {/* Cap Visor */}
            <mesh position={[0, 0.54, 0.36]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.62, 0.08, 0.32]} />
              <meshStandardMaterial color="#dc2626" roughness={0.6} />
            </mesh>
            {/* White Emblem Disc with 'M' */}
            <mesh position={[0, 0.68, 0.42]} rotation={[0.2, 0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
            {/* Iconic Curved Mustache */}
            <mesh position={[0, 0.16, 0.38]}>
              <boxGeometry args={[0.38, 0.09, 0.08]} />
              <meshStandardMaterial color="#291809" roughness={0.8} />
            </mesh>
            {/* Big Bulbous Nose */}
            <mesh position={[0, 0.26, 0.42]}>
              <sphereGeometry args={[0.12, 12, 12]} />
              <meshStandardMaterial color="#fca5a5" roughness={0.5} />
            </mesh>
          </group>
        )}

        {/* 3. BEERUS (BILLS): Upright Egyptian Cat Ears */}
        {isBeerus && (
          <group>
            {/* Left Cat Ear */}
            <mesh position={[-0.34, 0.78, 0]} rotation={[0, 0, 0.2]}>
              <coneGeometry args={[0.14, 0.65, 4]} />
              <meshStandardMaterial color="#7e22ce" roughness={0.6} />
            </mesh>
            {/* Right Cat Ear */}
            <mesh position={[0.34, 0.78, 0]} rotation={[0, 0, -0.2]}>
              <coneGeometry args={[0.14, 0.65, 4]} />
              <meshStandardMaterial color="#7e22ce" roughness={0.6} />
            </mesh>
            {/* Gold Earring on Left Ear */}
            <mesh position={[-0.36, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.07, 0.015, 8, 16]} />
              <meshStandardMaterial color="#eab308" metalness={0.8} />
            </mesh>
            {/* Feline Snout */}
            <mesh position={[0, 0.18, 0.38]}>
              <boxGeometry args={[0.24, 0.18, 0.14]} />
              <meshStandardMaterial color="#9333ea" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* 4. FREEZER (FRIEZA): Sleek Crown Amethyst Plate */}
        {isFrieza && (
          <group>
            {/* Amethyst Dome on Head */}
            <mesh position={[0, 0.56, 0]}>
              <sphereGeometry args={[0.38, 16, 16]} />
              <meshStandardMaterial color="#581c87" metalness={0.6} roughness={0.2} />
            </mesh>
            {/* Side Ear Guards / Vents */}
            <mesh position={[-0.38, 0.28, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.1, 12]} />
              <meshStandardMaterial color="#475569" roughness={0.4} />
            </mesh>
            <mesh position={[0.38, 0.28, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.1, 12]} />
              <meshStandardMaterial color="#475569" roughness={0.4} />
            </mesh>
          </group>
        )}
      </group>
      </group>

      {/* Cards in Hand positioned at tabletop height in front of the seated avatar's hands */}
      {cardCount > 0 && (
        <group position={[0, 0.88, 0.46]} rotation={[-0.18, 0, 0]}>
          {Array.from({ length: cardCount }).map((_, cIdx) => {
            const center = (cardCount - 1) / 2;
            const offset = cIdx - center;
            const cardX = offset * 0.068;
            const cardY = -Math.abs(offset) * 0.012;
            const cardZ = -Math.abs(offset) * 0.015;
            const rotZ = -offset * 0.16;

            return (
              <group key={cIdx} position={[cardX, cardY, cardZ]} rotation={[0, 0, rotZ]} scale={[1.0, 1.0, 1.0]}>
                <Card3D
                  position={[0, 0, 0]}
                  rotation={[0, 0, 0]}
                  isFaceDown={true}
                  isPlayable={false}
                />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
};
