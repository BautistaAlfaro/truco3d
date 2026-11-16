"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SeatTurnHighlightProps {
  /** Unit direction on the table plane (x, z) pointing from table center toward the seat. */
  direction: [number, number];
  /** World position of the seat floor point (used for the floor pool of light). */
  seatPosition: [number, number, number];
  isActive: boolean;
  /** Warm amber for opponents / teammate, brighter gold for the local player. */
  color?: string;
}

const TABLE_Y = 0.004;
const RIM_INNER = 0.47;
const RIM_OUTER = 0.54;
const RIM_ARC = Math.PI * 0.55;

/**
 * Subtle active-seat cue in 3D space: a soft felt rim arc on the table edge facing the
 * active seat plus a faint pool of light on the floor beneath it. Additive, depth-write
 * free materials so it blends with the existing lantern lighting instead of fighting it.
 */
export const SeatTurnHighlight: React.FC<SeatTurnHighlightProps> = ({
  direction,
  seatPosition,
  isActive,
  color = "#fbbf24"
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const rimMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rimGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const floorMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const level = useRef(0);

  // Ring geometry lies on XZ after rotating -90deg around X: local (x, y) -> world (x, 0, -y).
  const thetaStart = useMemo(() => {
    const center = Math.atan2(-direction[1], direction[0]);
    return center - RIM_ARC / 2;
  }, [direction]);

  useFrame((state, delta) => {
    level.current = THREE.MathUtils.damp(level.current, isActive ? 1 : 0, 5, delta);
    const l = level.current;

    if (groupRef.current) groupRef.current.visible = l > 0.01;
    if (l <= 0.01) return;

    const t = state.clock.getElapsedTime();
    const pulse = (Math.sin(t * 2.4) + 1) * 0.5; // 0..1, slow breathing

    if (rimMatRef.current) rimMatRef.current.opacity = l * (0.55 + pulse * 0.25);
    if (rimGlowMatRef.current) rimGlowMatRef.current.opacity = l * (0.14 + pulse * 0.1);
    if (floorMatRef.current) floorMatRef.current.opacity = l * (0.18 + pulse * 0.1);
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Table rim: crisp thin arc + wider soft halo */}
      <group position={[0, TABLE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh renderOrder={2}>
          <ringGeometry args={[RIM_OUTER - 0.012, RIM_OUTER, 64, 1, thetaStart, RIM_ARC]} />
          <meshBasicMaterial
            ref={rimMatRef}
            color={color}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh renderOrder={1}>
          <ringGeometry args={[RIM_INNER, RIM_OUTER, 64, 1, thetaStart, RIM_ARC]} />
          <meshBasicMaterial
            ref={rimGlowMatRef}
            color={color}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Faint pool of light on the floor under the active seat */}
      <mesh
        position={[seatPosition[0], seatPosition[1] + 0.012, seatPosition[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
      >
        <ringGeometry args={[0.2, 0.36, 48]} />
        <meshBasicMaterial
          ref={floorMatRef}
          color={color}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};
