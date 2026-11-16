"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 150;

export const DustMotes: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);

  // Initialize random particle positions and velocities in a cone/cylinder volume under the table lamp
  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 2.2;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = 0.2 + Math.random() * 3.6;
      pos[i * 3 + 2] = Math.sin(angle) * radius;

      vel[i * 3] = (Math.random() - 0.5) * 0.04;
      vel[i * 3 + 1] = 0.02 + Math.random() * 0.04; // Slow upward float
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }

    return { positions: pos, velocities: vel };
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const t = state.clock.getElapsedTime();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      // Gentle micro-swirl with sine wave
      arr[idx] += (velocities[idx] + Math.sin(t * 0.5 + i) * 0.02) * delta;
      arr[idx + 1] += velocities[idx + 1] * delta;
      arr[idx + 2] += (velocities[idx + 2] + Math.cos(t * 0.4 + i) * 0.02) * delta;

      // Loop particles if they rise too high or drift too far
      if (arr[idx + 1] > 3.8) {
        arr[idx + 1] = 0.2;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 2.0;
        arr[idx] = Math.cos(angle) * radius;
        arr[idx + 2] = Math.sin(angle) * radius;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.015}
        color="#fef08a"
        transparent
        opacity={0.24}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};
