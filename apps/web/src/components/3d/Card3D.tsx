"use client";

import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Card } from "@liars-truco/shared";
import { getCardBackTexture, getCardFrontTexture } from "./CardTexture";

interface Card3DProps {
  card?: Card;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  isPlayable?: boolean;
  isFaceDown?: boolean;
  suppressInternalHover?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: any) => void;
  onPointerUp?: (e: any) => void;
  onPointerOver?: (e: any) => void;
  onPointerOut?: (e: any) => void;
}

export const Card3D: React.FC<Card3DProps> = ({
  card,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  isPlayable = false,
  isFaceDown = false,
  suppressInternalHover = false,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerOver,
  onPointerOut
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const mountTime = useRef(performance.now());
  const isTableCard = rotation[0] < -1.0;

  // Target values for smooth lerp
  const targetY = !suppressInternalHover && hovered && isPlayable ? position[1] + 0.35 : position[1];
  const targetRotX = !suppressInternalHover && hovered && isPlayable ? rotation[0] - 0.2 : rotation[0];
  const targetRotZ = rotation[2];

  useFrame(() => {
    if (meshRef.current) {
      const elapsed = (performance.now() - mountTime.current) / 1000;
      const dropOffset = isTableCard && elapsed < 0.28 ? (0.28 - elapsed) * 1.6 : 0;

      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        targetY + dropOffset,
        0.22
      );
      meshRef.current.position.x = THREE.MathUtils.lerp(
        meshRef.current.position.x,
        position[0],
        0.18
      );
      meshRef.current.position.z = THREE.MathUtils.lerp(
        meshRef.current.position.z,
        position[2],
        0.18
      );

      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        targetRotX,
        0.18
      );
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        rotation[1],
        0.18
      );
      meshRef.current.rotation.z = THREE.MathUtils.lerp(
        meshRef.current.rotation.z,
        targetRotZ,
        0.18
      );
    }
  });

  const frontTexture = card ? getCardFrontTexture(card) : null;
  const backTexture = getCardBackTexture();

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        if (isPlayable && onClick) onClick();
      }}
      onPointerDown={(e) => {
        if (isPlayable && onPointerDown) {
          e.stopPropagation();
          onPointerDown(e);
        }
      }}
      onPointerUp={(e) => {
        if (onPointerUp) {
          e.stopPropagation();
          onPointerUp(e);
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (isPlayable) {
          setHovered(true);
          document.body.style.cursor = "pointer";
          if (onPointerOver) onPointerOver(e);
        }
      }}
      onPointerOut={(e) => {
        setHovered(false);
        document.body.style.cursor = "default";
        if (onPointerOut) onPointerOut(e);
      }}
    >
      {/* Front Face */}
      <mesh position={[0, 0, 0.006]} castShadow receiveShadow>
        <planeGeometry args={[1.2, 1.85]} />
        <meshStandardMaterial
          map={isFaceDown || !frontTexture ? backTexture : frontTexture}
          roughness={0.2}
          metalness={0.02}
          polygonOffset={true}
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Back Face */}
      <mesh position={[0, 0, -0.006]} rotation={[0, Math.PI, 0]} castShadow receiveShadow>
        <planeGeometry args={[1.2, 1.85]} />
        <meshStandardMaterial
          map={backTexture}
          roughness={0.2}
          metalness={0.02}
          polygonOffset={true}
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Clean Ivory Cardstock Core Edge with Playable Glow */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[1.18, 1.83, 0.01]} />
        <meshStandardMaterial
          color={isPlayable && hovered ? "#fde68a" : "#f8fafc"}
          emissive={isPlayable && hovered ? "#b45309" : "#000000"}
          emissiveIntensity={isPlayable && hovered ? 0.4 : 0}
          roughness={0.5}
        />
      </mesh>
    </group>
  );
};
