"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { presentationBus } from "./presentation-bus";

interface ActiveCallBanner {
  id: number;
  text: string;
  color: string;
  subText: string;
  startTime: number;
}

export const GameEffectsDirector: React.FC = () => {
  const [activeBanner, setActiveBanner] = useState<ActiveCallBanner | null>(null);
  const bannerGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      const bannerText =
        data.level === "vale_cuatro"
          ? "¡VALE CUATRO!"
          : data.level === "retruco"
          ? "¡RETRUCO!"
          : "¡TRUCO!";
      const bannerColor =
        data.level === "vale_cuatro"
          ? "#f43f5e"
          : data.level === "retruco"
          ? "#ea580c"
          : "#d97706";

      setActiveBanner({
        id: Date.now(),
        text: bannerText,
        color: bannerColor,
        subText: data.isLocalPlayer ? "TU CANTO" : "DESAFÍO",
        startTime: performance.now()
      });
    });

    const unsubEnvido = presentationBus.on("ENVIDO_CALLED", (data) => {
      const bannerText =
        data.callType === "falta_envido"
          ? "¡FALTA ENVIDO!"
          : data.callType === "real_envido"
          ? "¡REAL ENVIDO!"
          : "¡ENVIDO!";

      setActiveBanner({
        id: Date.now(),
        text: bannerText,
        color: "#3b82f6",
        subText: data.isLocalPlayer ? "TU CANTO" : "CANTO DE ENVIDO",
        startTime: performance.now()
      });
    });

    return () => {
      unsubTruco();
      unsubEnvido();
    };
  }, []);

  // Generate dynamic 3D high-resolution canvas text texture
  const bannerTexture = useMemo(() => {
    if (!activeBanner) return null;

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Dark sleek gradient background
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, "rgba(10, 15, 29, 0.95)");
    bg.addColorStop(0.5, "rgba(15, 23, 42, 0.98)");
    bg.addColorStop(1, "rgba(10, 15, 29, 0.95)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    // Glowing border outline
    ctx.strokeStyle = activeBanner.color;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 1016, 248);

    // Subtext (TU CANTO / DESAFÍO)
    ctx.font = "bold 26px 'Courier New', monospace";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "center";
    ctx.letterSpacing = "4px";
    ctx.fillText(activeBanner.subText, 512, 62);

    // Main Call Text with intense drop shadow
    ctx.shadowColor = activeBanner.color;
    ctx.shadowBlur = 24;
    ctx.font = "900 96px system-ui, Impact, sans-serif";
    ctx.fillStyle = activeBanner.color;
    ctx.fillText(activeBanner.text, 512, 172);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }, [activeBanner]);

  useFrame(() => {
    if (!activeBanner) return;

    const elapsed = (performance.now() - activeBanner.startTime) / 1000;
    if (elapsed > 1.6) {
      setActiveBanner(null);
      return;
    }

    if (bannerGroupRef.current) {
      // Compact entrance behind the front opponent, within POV 1 framing
      if (elapsed < 0.22) {
        const tScale = elapsed / 0.22;
        bannerGroupRef.current.scale.setScalar((0.1 + Math.sin(tScale * Math.PI * 0.5) * 0.9) * 0.26);
        bannerGroupRef.current.position.y = 0.52 + tScale * 0.08;
      } else {
        bannerGroupRef.current.scale.setScalar(0.26);
        const floatUp = (elapsed - 0.22) * 0.05;
        bannerGroupRef.current.position.y = 0.60 + floatUp;
      }
    }
  });

  if (!activeBanner || !bannerTexture) return null;

  return (
    <group ref={bannerGroupRef} position={[0, 0.60, -1.65]} scale={[0.26, 0.26, 0.26]}>
      {/* 3D Call Banner Plate */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[3.2, 0.8, 0.08]} />
        <meshStandardMaterial color="#0b0f19" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Front Face Text Canvas */}
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[3.16, 0.76]} />
        <meshBasicMaterial map={bannerTexture} transparent />
      </mesh>

      {/* Glowing Neon Top/Bottom Edge Lines */}
      <mesh position={[0, 0.4, 0.042]}>
        <boxGeometry args={[3.2, 0.025, 0.01]} />
        <meshBasicMaterial color={activeBanner.color} />
      </mesh>
      <mesh position={[0, -0.4, 0.042]}>
        <boxGeometry args={[3.2, 0.025, 0.01]} />
        <meshBasicMaterial color={activeBanner.color} />
      </mesh>
    </group>
  );
};
