"use client";

import React, { useRef, useState, useMemo, useEffect, Suspense } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Card, Suit } from "@liars-truco/shared";
import { getCardBackTexture, getCardFrontTexture } from "./CardTexture";

const GLB_CARDS_PATH = "/models/spanish_playing_cards_low-poly.glb";

// Preload the GLB so assets are cached immediately in memory
useGLTF.preload(GLB_CARDS_PATH);

interface Card3DProps {
  card?: Card;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  isPlayable?: boolean;
  isFaceDown?: boolean;
  suppressInternalHover?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

const SUIT_PREFIX: Record<Suit | string, string> = {
  [Suit.BASTO]: "Basto",
  [Suit.COPA]: "Copa",
  [Suit.ESPADA]: "Espada",
  [Suit.ORO]: "Oro"
};

const GLBCardMesh: React.FC<{ card?: Card; isFaceDown?: boolean }> = ({ card, isFaceDown = false }) => {
  const { scene } = useGLTF(GLB_CARDS_PATH);

  const cardNodeName = useMemo(() => {
    if (!card) return "Basto1";
    const prefix = SUIT_PREFIX[card.suit] || "Basto";
    return `${prefix}${card.value}`;
  }, [card]);

  const { frontMesh, backMesh } = useMemo(() => {
    const node = scene.getObjectByName(cardNodeName) || scene.getObjectByName("Basto1");
    const fallbackNode = scene.getObjectByName("Basto1");
    const front = (node?.children[0] || fallbackNode?.children[0]) as THREE.Mesh | undefined;
    const back = (node?.children[1] || fallbackNode?.children[1]) as THREE.Mesh | undefined;
    return { frontMesh: front, backMesh: back };
  }, [scene, cardNodeName]);

  if (!card || isFaceDown || !frontMesh || !backMesh) {
    return <FallbackCardMesh card={card} isFaceDown={isFaceDown} />;
  }

  // The raw geometry bounds are width 0.1053m x height 0.1652m.
  // Scale factor 0.835 normalizes it to real card dimensions: 0.088m x 0.138m (8.8cm x 13.8cm).
  return (
    <group
      scale={[0.835, 0.835, 0.835]}
      rotation={[0, isFaceDown || !card ? Math.PI : 0, 0]}
    >
      {frontMesh && (
        <mesh
          geometry={frontMesh.geometry}
          material={frontMesh.material}
          castShadow
          receiveShadow
        />
      )}
      {backMesh && (
        <mesh
          geometry={backMesh.geometry}
          material={backMesh.material}
          castShadow
          receiveShadow
        />
      )}
    </group>
  );
};

const FallbackCardMesh: React.FC<{ card?: Card; isFaceDown?: boolean }> = ({ card, isFaceDown = false }) => {
  const frontTexture = !isFaceDown && card ? getCardFrontTexture(card) : null;
  const backTexture = getCardBackTexture();

  return (
    <>
      {/* Front Face */}
      <mesh position={[0, 0, 0.0006]} castShadow receiveShadow>
        <planeGeometry args={[0.088, 0.138]} />
        <meshStandardMaterial
          map={isFaceDown || !frontTexture ? backTexture : frontTexture}
          roughness={0.25}
          metalness={0.02}
          polygonOffset={true}
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Back Face */}
      <mesh position={[0, 0, -0.0006]} rotation={[0, Math.PI, 0]} castShadow receiveShadow>
        <planeGeometry args={[0.088, 0.138]} />
        <meshStandardMaterial
          map={backTexture}
          roughness={0.25}
          metalness={0.02}
          polygonOffset={true}
          polygonOffsetFactor={-1}
        />
      </mesh>
    </>
  );
};

interface CardErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface CardErrorBoundaryState {
  hasError: boolean;
}

class CardErrorBoundary extends React.Component<CardErrorBoundaryProps, CardErrorBoundaryState> {
  constructor(props: CardErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): CardErrorBoundaryState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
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

  // Target values for smooth lerp
  const targetY = !suppressInternalHover && hovered && isPlayable ? position[1] + 0.35 : position[1];
  const targetRotX = !suppressInternalHover && hovered && isPlayable ? rotation[0] - 0.2 : rotation[0];
  const targetRotZ = rotation[2];

  useFrame((_, delta) => {
    if (meshRef.current) {
      const elapsed = (performance.now() - mountTime.current) / 1000;
      const dropOffset = isTableCard && elapsed < 0.28 ? (0.28 - elapsed) * 1.6 : 0;
      const alpha = Math.min(1, delta * 14);

      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        targetY + dropOffset,
        alpha
      );
      meshRef.current.position.x = THREE.MathUtils.lerp(
        meshRef.current.position.x,
        position[0],
        alpha
      );
      meshRef.current.position.z = THREE.MathUtils.lerp(
        meshRef.current.position.z,
        position[2],
        alpha
      );

      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        targetRotX,
        alpha
      );
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        rotation[1],
        alpha
      );
      meshRef.current.rotation.z = THREE.MathUtils.lerp(
        meshRef.current.rotation.z,
        targetRotZ,
        alpha
      );
    }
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
      {isFaceDown || !card ? (
        <FallbackCardMesh card={card} isFaceDown={isFaceDown} />
      ) : (
        <CardErrorBoundary fallback={<FallbackCardMesh card={card} isFaceDown={isFaceDown} />}>
          <Suspense fallback={<FallbackCardMesh card={card} isFaceDown={isFaceDown} />}>
            <GLBCardMesh card={card} isFaceDown={isFaceDown} />
          </Suspense>
        </CardErrorBoundary>
      )}

      {/* Playable Golden Aura / Rim Highlight */}
      {isPlayable && hovered && (
        <mesh position={[0, 0, -0.001]}>
          <planeGeometry args={[0.094, 0.144]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.65} />
        </mesh>
      )}
    </group>
  );
};
