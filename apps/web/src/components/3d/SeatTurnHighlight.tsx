"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SeatTurnHighlightProps {
  /** Unit direction on the table plane (x, z) pointing from table center toward the seat. */
  direction: [number, number];
  /** World position of the seat floor point (used for the floor pool of light). */
  seatPosition: [number, number, number];
  isActive: boolean;
  /** Initial warm gold/amber before fading to ember red as turn burns down. */
  color?: string;
}

const TABLE_Y = 0.0035;
const RIM_INNER = 0.355;
const RIM_OUTER = 0.369;
const RIM_ARC = Math.PI * 0.34;
const SEGMENTS = 16;
const SEG_ARC = RIM_ARC / SEGMENTS;
const TURN_BURN_DURATION_S = 20;

const COLOR_GOLD = new THREE.Color("#fbbf24");
const COLOR_ORANGE = new THREE.Color("#f97316");
const COLOR_RED = new THREE.Color("#ef4444");
const COLOR_EMBER = new THREE.Color("#ff3b1f");

/**
 * Slim active-seat cigarette-burn arc: compact & thin on the baize,
 * smoothly rotates with the active seat, fades gold -> orange -> red,
 * and burns down segment by segment like a lit cigarette.
 */
export const SeatTurnHighlight: React.FC<SeatTurnHighlightProps> = ({
  direction,
  seatPosition,
  isActive,
  color = "#fbbf24"
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const arcGroupRef = useRef<THREE.Group>(null);
  const segMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const floorMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const levelRef = useRef(0);
  const activeElapsedRef = useRef(0);
  const currentAngleRef = useRef<number | null>(null);
  const workColorRef = useRef(new THREE.Color(color));

  const targetAngle = useMemo(
    () => Math.atan2(-direction[1], direction[0]) - RIM_ARC / 2,
    [direction]
  );

  useEffect(() => {
    if (isActive) {
      activeElapsedRef.current = 0;
    }
  }, [isActive, direction]);

  useFrame((_, delta) => {
    levelRef.current = THREE.MathUtils.damp(levelRef.current, isActive ? 1 : 0, 5, delta);
    const l = levelRef.current;

    if (groupRef.current) groupRef.current.visible = l > 0.01;
    if (l <= 0.01) return;

    if (isActive) {
      activeElapsedRef.current += delta;
    }

    // Smooth angular rotation toward active player seat
    if (currentAngleRef.current === null) {
      currentAngleRef.current = targetAngle;
    } else {
      let diff = targetAngle - currentAngleRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      currentAngleRef.current += diff * Math.min(1, delta * 5);
    }

    const burnProgress = Math.min(1, activeElapsedRef.current / TURN_BURN_DURATION_S);
    if (arcGroupRef.current) {
      // Subtle slow sweep + seat alignment
      arcGroupRef.current.rotation.z = currentAngleRef.current + burnProgress * 0.08;
    }

    // Color fade: Gold (0) -> Orange (0.5) -> Red (1.0)
    const wc = workColorRef.current;
    if (burnProgress < 0.5) {
      wc.copy(COLOR_GOLD).lerp(COLOR_ORANGE, burnProgress * 2);
    } else {
      wc.copy(COLOR_ORANGE).lerp(COLOR_RED, (burnProgress - 0.5) * 2);
    }

    const litFloat = (1 - burnProgress) * SEGMENTS;
    const activeTipIdx = Math.max(0, Math.min(SEGMENTS - 1, Math.floor(litFloat)));

    for (let i = 0; i < SEGMENTS; i++) {
      const mat = segMatRefs.current[i];
      if (!mat) continue;
      if (i < activeTipIdx) {
        mat.color.copy(wc);
        mat.opacity = l * 0.78;
      } else if (i === activeTipIdx && litFloat > 0.05) {
        // Glowing cigarette ember tip at the burn front
        mat.color.copy(COLOR_EMBER);
        mat.opacity = l * 0.95;
      } else {
        // Consumed ash
        mat.opacity = 0;
      }
    }

    if (floorMatRef.current) {
      floorMatRef.current.color.copy(wc);
      floorMatRef.current.opacity = l * 0.16;
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Slim burning-cigarette arc on the felt */}
      <group position={[0, TABLE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <group ref={arcGroupRef}>
          {Array.from({ length: SEGMENTS }).map((_, i) => (
            <mesh key={i} renderOrder={2}>
              <ringGeometry
                args={[RIM_INNER, RIM_OUTER, 8, 1, i * SEG_ARC, SEG_ARC * 0.88]}
              />
              <meshBasicMaterial
                ref={(el) => {
                  segMatRefs.current[i] = el;
                }}
                color={color}
                transparent
                opacity={0}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Faint pool of light on the floor under the active seat */}
      <mesh
        position={[seatPosition[0], seatPosition[1] + 0.012, seatPosition[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
      >
        <ringGeometry args={[0.16, 0.28, 36]} />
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
