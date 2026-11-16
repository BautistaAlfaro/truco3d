"use client";

import React, { Suspense, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { DustMotes } from "./DustMotes";

const PULPERIA_NOIR_PATH = "/models/pulperia_noir.glb";
const LEGACY_SALOON_PATH = "/models/saloon.glb";

class EnvironmentErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const PulperiaNoirModel: React.FC = () => {
  const { scene } = useGLTF(PULPERIA_NOIR_PATH);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.receiveShadow = true;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        let isTransparentGlass = false;
        materials.forEach((mat) => {
          if (!mat) return;
          if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (stdMat.map) {
              stdMat.map.colorSpace = THREE.SRGBColorSpace;
            }
            if (stdMat.transparent && stdMat.opacity < 0.85) {
              isTransparentGlass = true;
            } else {
              stdMat.roughness = Math.max(stdMat.roughness, 0.32);
            }
            stdMat.needsUpdate = true;
          }
        });
        const isLantern = child.name.toLowerCase().includes("lantern");
        mesh.castShadow = !isTransparentGlass && !isLantern;
      }
    });
    return clone;
  }, [scene]);

  return <primitive object={clonedScene} position={[0, 0, 0]} />;
};

const LegacySaloonModel: React.FC = () => {
  const { scene } = useGLTF(LEGACY_SALOON_PATH);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        if (/Plane\d+|Object1[2-8]\d/i.test(child.name)) {
          child.visible = false;
        }
        child.castShadow = true;
        child.receiveShadow = true;
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.roughness = Math.max(mat.roughness, 0.45);
        }
      }
    });
    return clone;
  }, [scene]);

  return (
    <primitive
      object={clonedScene}
      position={[0.689, -0.694, -2.264]}
      rotation={[0, 0, 0]}
      scale={[0.035, 0.035, 0.035]}
    />
  );
};

/** Lightweight procedural Argentine Pulpería Noir room used while GLBs load or if missing. */
const ProceduralPulperiaFallback: React.FC = () => {
  return (
    <group name="ProceduralPulperiaFallback">
      {/* Dark wood plank floor at Y = -0.66m */}
      <mesh position={[0, -0.66, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#1f130c" roughness={0.86} metalness={0.04} />
      </mesh>
      {/* Back wall behind bar */}
      <mesh position={[0, 1.2, -4.6]} receiveShadow>
        <planeGeometry args={[12, 4.2]} />
        <meshStandardMaterial color="#1a120e" roughness={0.92} />
      </mesh>
      {/* Left & right walls */}
      <mesh position={[-4.8, 1.2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, 4.2]} />
        <meshStandardMaterial color="#18110d" roughness={0.92} />
      </mesh>
      <mesh position={[4.8, 1.2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, 4.2]} />
        <meshStandardMaterial color="#18110d" roughness={0.92} />
      </mesh>
      {/* Beamed ceiling */}
      <mesh position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#120b07" roughness={0.9} />
      </mesh>
      {/* Rustic bar counter in background (Z = -3.8m) */}
      <mesh position={[0, -0.14, -3.8]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 1.04, 0.7]} />
        <meshStandardMaterial color="#2a160c" roughness={0.72} />
      </mesh>
      {/* Moonlit window panes */}
      {[-4.75, 4.75].map((wx, idx) => (
        <mesh key={idx} position={[wx, 1.25, -1.8]} rotation={[0, wx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[1.3, 1.5]} />
          <meshStandardMaterial
            color="#3b5b8c"
            emissive="#6488c8"
            emissiveIntensity={0.35}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
};

export const SaloonEnvironment: React.FC = () => {
  return (
    <group name="SaloonEnvironmentRoot">
      {/* Primary Pulpería Noir GLB with nested fallback to legacy saloon or procedural room */}
      <EnvironmentErrorBoundary
        fallback={
          <EnvironmentErrorBoundary fallback={<ProceduralPulperiaFallback />}>
            <Suspense fallback={<ProceduralPulperiaFallback />}>
              <LegacySaloonModel />
            </Suspense>
          </EnvironmentErrorBoundary>
        }
      >
        <Suspense fallback={<ProceduralPulperiaFallback />}>
          <PulperiaNoirModel />
        </Suspense>
      </EnvironmentErrorBoundary>

      {/* Atmospheric floating dust motes under the table lantern */}
      <DustMotes />

      {/* Warm Kerosene Lantern Key Fill over the Truco gaming table (no ambientLight here; owned by LightingController) */}
      <pointLight
        position={[0, 1.52, 0.15]}
        color="#ffcf7a"
        intensity={1.35}
        distance={5.5}
        decay={1.6}
      />

      {/* Gentle Face & Hand Fill so morph expressions and cards in hand read clearly */}
      <pointLight
        position={[0, 0.95, 0.75]}
        color="#ffcf7a"
        intensity={0.55}
        distance={3.5}
        decay={1.8}
      />

      {/* Warm Kerosene Lantern over the Bar Counter (aligned with bar lantern at X=+0.85, Z=-3.65) */}
      <pointLight
        position={[0.85, 1.60, -3.65]}
        color="#ffcf7a"
        intensity={1.8}
        distance={7.5}
        decay={1.5}
      />

      {/* Subtle Cool Moonlight Rim from Left & Right Windows */}
      <pointLight
        position={[-3.8, 1.6, -0.5]}
        color="#6488c8"
        intensity={0.85}
        distance={6.5}
        decay={1.5}
      />
      <pointLight
        position={[3.8, 1.6, -0.5]}
        color="#6488c8"
        intensity={0.85}
        distance={6.5}
        decay={1.5}
      />
    </group>
  );
};
