"use client";

import React, { useMemo } from "react";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";

// A single 3D wooden matchstick with a red sulfur head
const MatchStick: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => {
  return (
    <group position={position} rotation={rotation}>
      {/* Wooden Stick */}
      <mesh castShadow position={[0, 0.12, 0]}>
        <boxGeometry args={[0.016, 0.24, 0.016]} />
        <meshStandardMaterial color="#d4a373" roughness={0.8} />
      </mesh>
      {/* Red Sulfur Head */}
      <mesh castShadow position={[0, 0.245, 0]}>
        <sphereGeometry args={[0.015, 10, 10]} />
        <meshStandardMaterial color="#dc2626" roughness={0.4} />
      </mesh>
    </group>
  );
};

// Generates up to 5 matchsticks for a traditional Truco tally box
const MatchBox: React.FC<{
  count: number; // 0 to 5
  center: [number, number, number];
}> = ({ count, center }) => {
  const [cx, cy, cz] = center;
  const d = 0.11;

  return (
    <group>
      {/* 1: Left Vertical */}
      {count >= 1 && (
        <MatchStick
          position={[cx - d, cy, cz - d]}
          rotation={[0, 0, 0]}
        />
      )}
      {/* 2: Top Horizontal */}
      {count >= 2 && (
        <MatchStick
          position={[cx - d, cy + 0.002, cz - d]}
          rotation={[0, 0, -Math.PI / 2]}
        />
      )}
      {/* 3: Right Vertical */}
      {count >= 3 && (
        <MatchStick
          position={[cx + d, cy + 0.004, cz - d]}
          rotation={[0, 0, 0]}
        />
      )}
      {/* 4: Bottom Horizontal */}
      {count >= 4 && (
        <MatchStick
          position={[cx - d, cy + 0.006, cz + d]}
          rotation={[0, 0, -Math.PI / 2]}
        />
      )}
      {/* 5: Diagonal Cross */}
      {count >= 5 && (
        <MatchStick
          position={[cx - d * 0.9, cy + 0.01, cz - d * 0.9]}
          rotation={[0, 0, -Math.PI / 4]}
        />
      )}
    </group>
  );
};

export const TableScoreNotebook: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const localTeamId = useMemo(() => {
    return gameState?.players.find((p) => p.id === playerId)?.teamId || "team_a";
  }, [gameState, playerId]);

  const teamA = gameState?.teams.find((t) => t.id === "team_a");
  const teamB = gameState?.teams.find((t) => t.id === "team_b");

  const scoreNos = localTeamId === "team_a" ? teamA?.score ?? 0 : teamB?.score ?? 0;
  const scoreEllos = localTeamId === "team_a" ? teamB?.score ?? 0 : teamA?.score ?? 0;
  const target = gameState?.config.targetScore ?? 15;

  // Generate procedural canvas texture for the notebook page
  const pageTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Aged cream paper background
    ctx.fillStyle = "#faf5ea";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle blue margin line
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    for (let y = 80; y < canvas.height - 40; y += 36) {
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(canvas.width - 30, y);
      ctx.stroke();
    }

    // Center vertical dividing line
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 40);
    ctx.lineTo(canvas.width / 2, canvas.height - 40);
    ctx.stroke();

    // Column Headers
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 32px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("NOSOTROS", canvas.width * 0.26, 68);
    ctx.fillText("ELLOS", canvas.width * 0.74, 68);

    // Target Score Subtitle
    ctx.font = "italic 18px 'Courier New', monospace";
    ctx.fillStyle = "#64748b";
    ctx.fillText(`A ${target} PTS`, canvas.width / 2, 34);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    return texture;
  }, [target]);

  // Position: On the right side of the local player's POV
  // Local POV camera is at [0, 4.2, 4.6] looking at [0, -0.25, 0].
  // Right side on felt: X ≈ 1.75, Y = -0.33, Z ≈ 1.25.
  // Rotated slightly towards the local camera for optimal readability.
  return (
    <group position={[1.8, -0.325, 1.25]} rotation={[-Math.PI / 2 + 0.12, 0, -0.15]}>
      {/* Wooden Cover / Notebook Base */}
      <mesh castShadow receiveShadow position={[0, -0.015, 0]}>
        <boxGeometry args={[1.05, 0.02, 1.45]} />
        <meshStandardMaterial color="#451a03" roughness={0.7} />
      </mesh>

      {/* Spiral Wire Top Rings */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-0.4 + i * 0.1, 0.015, -0.71]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.03, 0.006, 8, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}

      {/* Paper Page Surface */}
      <mesh receiveShadow position={[0, 0.002, 0]}>
        <planeGeometry args={[0.98, 1.38]} />
        {pageTexture ? (
          <meshStandardMaterial map={pageTexture} roughness={0.9} />
        ) : (
          <meshStandardMaterial color="#faf5ea" roughness={0.9} />
        )}
      </mesh>

      {/* Matchsticks for NOSOTROS (Left Column on Page) */}
      <group position={[-0.24, 0.01, -0.25]}>
        {Array.from({ length: Math.ceil(target / 5) }).map((_, boxIdx) => {
          const pointsInBox = Math.max(0, Math.min(5, scoreNos - boxIdx * 5));
          if (pointsInBox <= 0) return null;
          return (
            <MatchBox
              key={`nos_box_${boxIdx}`}
              count={pointsInBox}
              center={[0, 0, boxIdx * 0.38]}
            />
          );
        })}
      </group>

      {/* Matchsticks for ELLOS (Right Column on Page) */}
      <group position={[0.24, 0.01, -0.25]}>
        {Array.from({ length: Math.ceil(target / 5) }).map((_, boxIdx) => {
          const pointsInBox = Math.max(0, Math.min(5, scoreEllos - boxIdx * 5));
          if (pointsInBox <= 0) return null;
          return (
            <MatchBox
              key={`ellos_box_${boxIdx}`}
              count={pointsInBox}
              center={[0, 0, boxIdx * 0.38]}
            />
          );
        })}
      </group>
    </group>
  );
};
