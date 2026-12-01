"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

function drawTallyBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  points: number,
  strokeColor: string
) {
  const half = size / 2;

  // Faint chalk/pencil guide square
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - half, cy - half, size, size);

  if (points <= 0) {
    ctx.restore();
    return;
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";

  const drawStroke = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  // 1: Left vertical
  if (points >= 1) drawStroke(cx - half, cy - half, cx - half, cy + half);
  // 2: Top horizontal
  if (points >= 2) drawStroke(cx - half, cy - half, cx + half, cy - half);
  // 3: Right vertical
  if (points >= 3) drawStroke(cx + half, cy - half, cx + half, cy + half);
  // 4: Bottom horizontal
  if (points >= 4) drawStroke(cx - half, cy + half, cx + half, cy + half);
  // 5: Diagonal slash (fósforo)
  if (points >= 5) drawStroke(cx - half - 4, cy + half + 4, cx + half + 4, cy - half - 4);

  ctx.restore();
}

export const TableScoreNotebook: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);
  const pageMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const prevScoresRef = useRef<{ nos: number; ellos: number } | null>(null);
  const pulseTimerRef = useRef(0);

  const localTeamId = useMemo(() => {
    return gameState?.players.find((p) => p.id === playerId)?.teamId || "team_a";
  }, [gameState, playerId]);

  const teamA = gameState?.teams.find((t) => t.id === "team_a");
  const teamB = gameState?.teams.find((t) => t.id === "team_b");

  const scoreNos = localTeamId === "team_a" ? teamA?.score ?? 0 : teamB?.score ?? 0;
  const scoreEllos = localTeamId === "team_a" ? teamB?.score ?? 0 : teamA?.score ?? 0;
  const target = gameState?.config.targetScore ?? 15;

  useEffect(() => {
    const prev = prevScoresRef.current;
    if (prev && (scoreNos > prev.nos || scoreEllos > prev.ellos)) {
      pulseTimerRef.current = 1.1;
      audioManager.playUiClick();
    }
    prevScoresRef.current = { nos: scoreNos, ellos: scoreEllos };
  }, [scoreNos, scoreEllos]);

  useFrame((_, delta) => {
    const mat = pageMatRef.current;
    if (!mat) return;
    if (pulseTimerRef.current > 0 && !reduceEffects) {
      pulseTimerRef.current = Math.max(0, pulseTimerRef.current - Math.min(delta, 0.05));
      const flash = Math.sin((pulseTimerRef.current / 1.1) * Math.PI) * 0.42;
      mat.emissiveIntensity = flash;
    } else if (mat.emissiveIntensity !== 0) {
      mat.emissiveIntensity = 0;
    }
  });

  const pageTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Aged cream paper background
    ctx.fillStyle = "#f7f0df";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle ruled lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    for (let y = 138; y < canvas.height - 32; y += 44) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(canvas.width - 28, y);
      ctx.stroke();
    }

    // Center vertical dividing line
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 64);
    ctx.lineTo(canvas.width / 2, canvas.height - 28);
    ctx.stroke();

    // Header underline
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(28, 128);
    ctx.lineTo(canvas.width - 28, 128);
    ctx.stroke();

    // Target subtitle
    ctx.fillStyle = "#78350f";
    ctx.font = "bold 22px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`TRUCO · A ${target} PTS`, canvas.width / 2, 42);

    // Column Headers + Live Numeric Scores
    ctx.font = "900 38px Georgia, serif";
    ctx.fillStyle = "#0f3b28";
    ctx.fillText(`NOS (${scoreNos})`, canvas.width * 0.25, 108);

    ctx.fillStyle = "#7f1d1d";
    ctx.fillText(`ELLOS (${scoreEllos})`, canvas.width * 0.75, 108);

    // Buenas / Malas divider when playing to 30
    if (target === 30) {
      const divY = 428;
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(28, divY);
      ctx.lineTo(canvas.width - 28, divY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#991b1b";
      ctx.font = "bold 18px Georgia, serif";
      ctx.fillText("MALAS ▲   |   BUENAS ▼", canvas.width / 2, divY - 8);
    }

    // Draw 5-point Truco tally boxes (3 boxes for 15 pts; 6 boxes for 30 pts)
    const totalBoxes = Math.ceil(target / 5);
    const boxSize = target === 30 ? 64 : 88;
    const startY = target === 30 ? 185 : 210;
    const rowStep = target === 30 ? 94 : 155;

    for (let i = 0; i < totalBoxes; i++) {
      const extraBuenasGap = target === 30 && i >= 3 ? 26 : 0;
      const cy = startY + i * rowStep + extraBuenasGap;
      const nosPts = Math.max(0, Math.min(5, scoreNos - i * 5));
      const ellosPts = Math.max(0, Math.min(5, scoreEllos - i * 5));

      drawTallyBox(ctx, canvas.width * 0.25, cy, boxSize, nosPts, "#0f3b28");
      drawTallyBox(ctx, canvas.width * 0.75, cy, boxSize, ellosPts, "#7f1d1d");
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  }, [scoreNos, scoreEllos, target]);

  useEffect(() => {
    return () => {
      pageTexture?.dispose();
    };
  }, [pageTexture]);

  return (
    <group position={[0.31, 0.022, 0.24]} rotation={[-Math.PI / 2 + 0.22, 0, -0.24]} scale={[1.28, 1.28, 1.28]}>
      {/* Leather/wood cover backing */}
      <mesh castShadow receiveShadow position={[0, 0, -0.003]}>
        <boxGeometry args={[0.155, 0.215, 0.005]} />
        <meshStandardMaterial color="#3b1a0a" roughness={0.72} />
      </mesh>

      {/* Spiral wire top rings */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-0.058 + i * 0.0145, 0.106, 0.001]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.0045, 0.001, 8, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.22} />
        </mesh>
      ))}

      {/* Paper Page Surface */}
      <mesh receiveShadow position={[0, 0, 0.0005]}>
        <planeGeometry args={[0.145, 0.205]} />
        {pageTexture ? (
          <meshStandardMaterial
            ref={pageMatRef}
            map={pageTexture}
            emissive="#fbbf24"
            emissiveIntensity={0}
            roughness={0.85}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        ) : (
          <meshStandardMaterial ref={pageMatRef} color="#f7f0df" emissive="#fbbf24" emissiveIntensity={0} roughness={0.85} />
        )}
      </mesh>
    </group>
  );
};
