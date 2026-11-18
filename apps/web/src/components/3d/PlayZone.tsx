"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PlayZoneProps {
  isHighlight?: boolean;
  is2v2?: boolean;
}

export const PLAY_SECTOR_TRANSFORMS: Record<
  0 | 1 | 2 | 3,
  { pos: [number, number, number]; rotZ: number; label: string }
> = {
  0: { pos: [0, 0.002, 0.155], rotZ: 0.04, label: "South" },
  1: { pos: [0.185, 0.002, 0], rotZ: 0.38, label: "East" },
  2: { pos: [0, 0.002, -0.155], rotZ: -0.04, label: "North" },
  3: { pos: [-0.185, 0.002, 0], rotZ: -0.38, label: "West" }
};

export const PlayZone: React.FC<PlayZoneProps> = ({ isHighlight = false, is2v2 = false }) => {
  const southRingRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    if (!southRingRef.current) return;
    if (isHighlight) {
      const t = state.clock.getElapsedTime();
      const pulse = (Math.sin(t * 3.2) + 1) * 0.5;
      southRingRef.current.opacity = 0.28 + pulse * 0.34;
    } else {
      southRingRef.current.opacity = 0.14;
    }
  });

  const activeSectors: Array<0 | 1 | 2 | 3> = is2v2 ? [0, 1, 2, 3] : [0, 2];

  return (
    <group position={[0, 0.0015, 0]}>
      {/* Subtle central table ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.315, 0.322, 64]} />
        <meshBasicMaterial
          color="#c59b4f"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>

      {/* 4 Cardinal Play Sectors (South & North in 1v1; all 4 in 2v2) */}
      {activeSectors.map((sectorIdx) => {
        const sector = PLAY_SECTOR_TRANSFORMS[sectorIdx];
        const isSouth = sectorIdx === 0;
        const w = 0.098;
        const h = 0.148;
        const t = 0.003;

        return (
          <group
            key={sector.label}
            position={sector.pos}
            rotation={[-Math.PI / 2, 0, sector.rotZ]}
          >
            {/* Subtle dark felt inset */}
            <mesh>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial
                color={isSouth && isHighlight ? "#fbbf24" : "#0d422a"}
                transparent
                opacity={isSouth && isHighlight ? 0.14 : 0.24}
                depthWrite={false}
              />
            </mesh>

            {/* Thin aged-bronze sector border (4 hairlines) */}
            <mesh position={[0, h / 2, 0.0002]}>
              <planeGeometry args={[w, t]} />
              <meshBasicMaterial
                ref={isSouth ? southRingRef : undefined}
                color={isSouth && isHighlight ? "#fbbf24" : "#c59b4f"}
                transparent
                opacity={isSouth && isHighlight ? 0.45 : 0.18}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, -h / 2, 0.0002]}>
              <planeGeometry args={[w, t]} />
              <meshBasicMaterial
                color={isSouth && isHighlight ? "#fbbf24" : "#c59b4f"}
                transparent
                opacity={isSouth && isHighlight ? 0.45 : 0.18}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[-w / 2, 0, 0.0002]}>
              <planeGeometry args={[t, h]} />
              <meshBasicMaterial
                color={isSouth && isHighlight ? "#fbbf24" : "#c59b4f"}
                transparent
                opacity={isSouth && isHighlight ? 0.45 : 0.18}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[w / 2, 0, 0.0002]}>
              <planeGeometry args={[t, h]} />
              <meshBasicMaterial
                color={isSouth && isHighlight ? "#fbbf24" : "#c59b4f"}
                transparent
                opacity={isSouth && isHighlight ? 0.45 : 0.18}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
