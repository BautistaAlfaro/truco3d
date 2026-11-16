"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 80;

export const DustMotes: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);

  // Soft circular radial alpha sprite texture (eliminates square WebGL points)
  const spriteTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255, 240, 196, 1)");
      grad.addColorStop(0.35, "rgba(255, 224, 150, 0.55)");
      grad.addColorStop(1, "rgba(255, 207, 122, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      spriteTexture.dispose();
    };
  }, [spriteTexture]);

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 2.1;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = -0.3 + Math.random() * 2.6;
      pos[i * 3 + 2] = Math.sin(angle) * radius;

      vel[i * 3] = (Math.random() - 0.5) * 0.025;
      vel[i * 3 + 1] = 0.015 + Math.random() * 0.025;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.025;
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
      arr[idx] += (velocities[idx] + Math.sin(t * 0.45 + i) * 0.012) * delta;
      arr[idx + 1] += velocities[idx + 1] * delta;
      arr[idx + 2] += (velocities[idx + 2] + Math.cos(t * 0.35 + i) * 0.012) * delta;

      if (arr[idx + 1] > 2.4) {
        arr[idx + 1] = -0.3;
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 1.9;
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
        map={spriteTexture}
        size={0.018}
        sizeAttenuation
        color="#ffcf7a"
        transparent
        opacity={0.18}
        alphaTest={0.01}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};
