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
export const CARD_THICKNESS = 0.00038;
export const CARD_CORNER_RADIUS = 0.0056;

const CORNER_CURVE_SEGMENTS = 8;

const createRoundedRectShape = (width: number, height: number, radius: number): THREE.Shape => {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
};

let cachedFaceGeo: THREE.BufferGeometry | null = null;
let cachedRimGeo: THREE.BufferGeometry | null = null;
let cachedHoverRingGeo: THREE.BufferGeometry | null = null;

function getCardFaceGeometry(): THREE.BufferGeometry {
  if (cachedFaceGeo) return cachedFaceGeo;
  const shape = createRoundedRectShape(CARD_WIDTH, CARD_HEIGHT, CARD_CORNER_RADIUS);
  const geo = new THREE.ShapeGeometry(shape, CORNER_CURVE_SEGMENTS);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + CARD_WIDTH / 2) / CARD_WIDTH;
    uvs[i * 2 + 1] = (pos.getY(i) + CARD_HEIGHT / 2) / CARD_HEIGHT;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  cachedFaceGeo = geo;
  return geo;
}

function getCardRimGeometry(): THREE.BufferGeometry {
  if (cachedRimGeo) return cachedRimGeo;
  const shape = createRoundedRectShape(CARD_WIDTH, CARD_HEIGHT, CARD_CORNER_RADIUS);
  const rawPts = shape.getPoints(CORNER_CURVE_SEGMENTS);
  if (rawPts.length > 2 && rawPts[rawPts.length - 1].distanceToSquared(rawPts[0]) < 1e-10) {
    rawPts.pop();
  }

  const n = rawPts.length;
  const halfT = CARD_THICKNESS / 2;
  const positions = new Float32Array(n * 2 * 3);
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const p = rawPts[i];
    positions[i * 6 + 0] = p.x;
    positions[i * 6 + 1] = p.y;
    positions[i * 6 + 2] = halfT;
    positions[i * 6 + 3] = p.x;
    positions[i * 6 + 4] = p.y;
    positions[i * 6 + 5] = -halfT;

    const next = (i + 1) % n;
    const f0 = i * 2;
    const b0 = i * 2 + 1;
    const f1 = next * 2;
    const b1 = next * 2 + 1;

    // CCW contour in XY -> edge1(p0->p1) x edge2(front->back) points outward
    const pn = rawPts[next];
    const ex = pn.x - p.x;
    const ey = pn.y - p.y;
    const nx = ey;
    const ny = -ex;
    const midX = (p.x + pn.x) * 0.5;
    const midY = (p.y + pn.y) * 0.5;
    if (nx * midX + ny * midY >= 0) {
      indices.push(f0, f1, b1, f0, b1, b0);
    } else {
      indices.push(f0, b1, f1, f0, b0, b1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  cachedRimGeo = geo;
  return geo;
}

function getCardHoverRingGeometry(): THREE.BufferGeometry {
  if (cachedHoverRingGeo) return cachedHoverRingGeo;
  const outer = createRoundedRectShape(
    CARD_WIDTH + 0.0055,
    CARD_HEIGHT + 0.0055,
    CARD_CORNER_RADIUS + 0.0022
  );
  const inner = createRoundedRectShape(
    CARD_WIDTH - 0.0005,
    CARD_HEIGHT - 0.0005,
    CARD_CORNER_RADIUS
  );
  outer.holes.push(inner);
  const geo = new THREE.ShapeGeometry(outer, CORNER_CURVE_SEGMENTS);
  geo.computeVertexNormals();
  cachedHoverRingGeo = geo;
  return geo;
}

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
  const faceGeo = useMemo(() => getCardFaceGeometry(), []);
  const rimGeo = useMemo(() => getCardRimGeometry(), []);

  const faceOffset = CARD_THICKNESS / 2 + 0.00006;

  return (
    <group>
      {/* Die-cut rounded perimeter edge (0.38mm paper core) */}
      <mesh geometry={rimGeo} receiveShadow>
        <meshStandardMaterial color="#e5d9bf" roughness={0.58} metalness={0.02} />
      </mesh>

      {/* Rounded Front Face */}
      <mesh position={[0, 0, faceOffset]} geometry={faceGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={isFaceDown || !frontTexture ? backTexture : frontTexture}
          roughness={0.34}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Rounded Back Face */}
      <mesh
        position={[0, 0, -faceOffset]}
        rotation={[0, Math.PI, 0]}
        geometry={faceGeo}
        receiveShadow
      >
        <meshStandardMaterial
          map={backTexture}
          roughness={0.36}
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
  const hoverRingGeo = useMemo(() => getCardHoverRingGeometry(), []);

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

      {/* Die-cut Playable Golden Rim Highlight */}
      {isPlayable && hovered && (
        <mesh position={[0, 0, -CARD_THICKNESS * 0.8]} geometry={hoverRingGeo}>
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.62} />
        </mesh>
      )}
    </group>
  );
};
