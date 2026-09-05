"use client";

import React, { useMemo } from "react";
import * as THREE from "three";

export const GameTable: React.FC = () => {
  // 1. Procedural Dark Worn Oak Wood Rim Texture
  const woodTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Rich dark espresso oak base
    ctx.fillStyle = "#2c1509";
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle natural wood grain lines
    ctx.strokeStyle = "#1b0c05";
    ctx.lineWidth = 2.5;
    for (let x = 32; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 12, 340, x - 12, 680, x + 6, 1024);
      ctx.stroke();
    }

    // Outer edge bevel darkening
    const grad = ctx.createRadialGradient(512, 512, 360, 512, 512, 512);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }, []);

  // 2. Procedural Argentine Truco Green Baize (Felt) Texture with Water Rings
  const feltTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Deep classic casino/bar emerald green felt base
    ctx.fillStyle = "#154726";
    ctx.fillRect(0, 0, 1024, 1024);

    // Radial vignette on felt surface
    const rad = ctx.createRadialGradient(512, 512, 140, 512, 512, 512);
    rad.addColorStop(0, "rgba(28, 88, 48, 0.45)");
    rad.addColorStop(0.7, "rgba(18, 62, 32, 0.2)");
    rad.addColorStop(1, "rgba(8, 30, 15, 0.85)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Micro-weave fabric noise
    const imgData = ctx.getImageData(0, 0, 1024, 1024);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const noise = (Math.random() - 0.5) * 18;
      d[i] = Math.min(255, Math.max(0, d[i] + noise));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + noise));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);

    // Elegant gold pinstripe border
    ctx.strokeStyle = "rgba(217, 119, 6, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(512, 512, 450, 0, Math.PI * 2);
    ctx.stroke();

    // Authentic water glass condensation stains (from whiskey glasses)
    const drawRingStain = (x: number, y: number, r: number) => {
      ctx.strokeStyle = "rgba(10, 35, 18, 0.5)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(14, 45, 23, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 2, y - 2, r * 0.94, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawRingStain(270, 710, 48); // Near south/left
    drawRingStain(760, 290, 46); // Near north/right
    drawRingStain(720, 680, 42); // Near score notebook

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }, []);

  return (
    <group position={[0, -0.6, 0]}>
      {/* 1. Heavy Beveled Dark Oak Outer Rim */}
      <mesh position={[0, 0, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.25, 3.4, 0.45, 48]} />
        <meshStandardMaterial
          map={woodTexture || undefined}
          color="#2a1408"
          roughness={0.52}
          metalness={0.08}
        />
      </mesh>

      {/* 2. Outer Protective Brass Trim Ring */}
      <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[3.24, 0.03, 12, 48]} />
        <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* 3. Beveled Wooden Border Ring */}
      <mesh position={[0, 0.222, 0]} receiveShadow>
        <cylinderGeometry args={[3.15, 3.15, 0.02, 48]} />
        <meshStandardMaterial
          map={woodTexture || undefined}
          color="#381d0f"
          roughness={0.45}
          metalness={0.08}
        />
      </mesh>

      {/* 4. Authentic Green Felt (Baize) Playing Surface */}
      <mesh position={[0, 0.225, 0]} receiveShadow>
        <cylinderGeometry args={[2.78, 2.78, 0.022, 48]} />
        <meshStandardMaterial
          map={feltTexture || undefined}
          color="#154726"
          roughness={0.88}
          metalness={0.0}
        />
      </mesh>

      {/* 5. Inset Brass Dividing Ring between Wood and Felt */}
      <mesh position={[0, 0.237, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.76, 2.79, 48]} />
        <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.28} />
      </mesh>

      {/* 6. Subtle Gold Inlay Trick Zone Boundary */}
      <mesh position={[0, 0.238, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[1.65, 1.67, 48]} />
        <meshBasicMaterial color="#ca8a04" transparent opacity={0.32} />
      </mesh>

      {/* 7. Heavy Carved Tavern Pedestal */}
      <mesh position={[0, -2.2, 0]} castShadow>
        <cylinderGeometry args={[1.0, 1.5, 4.0, 24]} />
        <meshStandardMaterial color="#1e0c03" roughness={0.75} />
      </mesh>

      {/* 8. Quad Floor Brackets */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((rot, idx) => (
        <mesh key={idx} position={[0, -3.8, 0]} rotation={[0, rot, 0]} castShadow>
          <boxGeometry args={[0.4, 0.3, 2.4]} />
          <meshStandardMaterial color="#170902" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};
