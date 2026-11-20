"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";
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
  disableMountDrop?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

export const CARD_WIDTH = 0.088;
export const CARD_HEIGHT = 0.138;
export const CARD_THICKNESS = 0.0014;

const PhysicalCardMesh: React.FC<{ card?: Card; isFaceDown?: boolean }> = ({
  card,
  isFaceDown = false
}) => {
  const highContrastCards = useGameStore(state => state.accessibilitySettings.highContrastCards);
  const deckStyle = useGameStore(state => state.deckStyle);
  const frontTexture = useMemo(
    () => (!isFaceDown && card ? getCardFrontTexture(card, highContrastCards) : null),
    [card, isFaceDown, highContrastCards, deckStyle]
  );
  const backTexture = useMemo(() => getCardBackTexture(), []);

  return (
    <group>
      {/* Card Stock Core with physical edge thickness (zero floating paper look) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[CARD_WIDTH, CARD_HEIGHT, CARD_THICKNESS]} />
        <meshStandardMaterial color="#e8dec6" roughness={0.62} metalness={0.02} />
      </mesh>

      {/* Front Face */}
      <mesh position={[0, 0, CARD_THICKNESS / 2 + 0.00015]} receiveShadow>
        <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
        <meshStandardMaterial
          map={isFaceDown || !frontTexture ? backTexture : frontTexture}
          roughness={0.38}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Back Face */}
      <mesh
        position={[0, 0, -(CARD_THICKNESS / 2 + 0.00015)]}
        rotation={[0, Math.PI, 0]}
        receiveShadow
      >
        <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
        <meshStandardMaterial
          map={backTexture}
          roughness={0.4}
          metalness={0.03}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
    </group>
  );
};

export const Card3D: React.FC<Card3DProps> = ({
  card,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  isPlayable = false,
  isFaceDown = false,
  suppressInternalHover = false,
  disableMountDrop = false,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerOver,
  onPointerOut
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const mountTime = useRef(performance.now());
  const isTableCard = !disableMountDrop && rotation[0] < -1.0;

  useEffect(() => {
    if (!isPlayable && hovered) {
      setHovered(false);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
    }
  }, [isPlayable, hovered]);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
    };
  }, []);

  const targetY = !suppressInternalHover && hovered && isPlayable ? position[1] + 0.03 : position[1];
  const targetRotX = !suppressInternalHover && hovered && isPlayable ? rotation[0] - 0.16 : rotation[0];
  const targetRotZ = rotation[2];

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const elapsed = (performance.now() - mountTime.current) / 1000;
    const dropOffset = isTableCard && elapsed < 0.24 ? (0.24 - elapsed) * 0.45 : 0;
    const alpha = Math.min(1, delta * 9);

    meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, position[0], alpha);
    meshRef.current.position.y = THREE.MathUtils.lerp(
      meshRef.current.position.y,
      targetY + dropOffset,
      alpha
    );
    meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, position[2], alpha);

    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetRotX, alpha);
    meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, rotation[1], alpha);
    meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, targetRotZ, alpha);
  });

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
      <PhysicalCardMesh card={card} isFaceDown={isFaceDown} />

      {/* Playable Golden Aura / Rim Highlight */}
      {isPlayable && hovered && (
        <mesh position={[0, 0, -CARD_THICKNESS]}>
          <planeGeometry args={[CARD_WIDTH + 0.008, CARD_HEIGHT + 0.008]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} />
        </mesh>
      )}
    </group>
  );
};
