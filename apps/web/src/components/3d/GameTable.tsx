"use client";

import React, { Suspense, useEffect, useMemo } from "react";
import { ContactShadows, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { createWornFeltTextureSet } from "./felt-texture";

const PULPERIA_TABLE_PATH = "/models/pulperia_table.glb";

class TableErrorBoundary extends React.Component<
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

const PulperiaTableModel: React.FC = () => {
  const { scene } = useGLTF(PULPERIA_TABLE_PATH);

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
            }
            stdMat.needsUpdate = true;
          }
        });
        mesh.castShadow = !isTransparentGlass;
      }
    });
    return clone;
  }, [scene]);

  return <primitive object={clonedScene} position={[0, 0, 0]} />;
};

const CHAIR_TRANSFORMS: Array<{ pos: [number, number, number]; rotY: number }> = [
  { pos: [0, -0.66, -1.28], rotY: 0 },
  { pos: [0, -0.66, 1.28], rotY: Math.PI },
  { pos: [-1.18, -0.66, 0], rotY: Math.PI / 2 },
  { pos: [1.18, -0.66, 0], rotY: -Math.PI / 2 }
];

/** Clean fallback table + 4 chairs matching exact pulperia_table.glb coordinates (felt Y=0, floor Y=-0.66). */
const FallbackPulperiaTable: React.FC = () => {
  return (
    <group name="FallbackPulperiaTable">
      {/* Dark mahogany outer rim */}
      <mesh position={[0, -0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.85, 0.05, 36]} />
        <meshStandardMaterial color="#2b170d" roughness={0.55} metalness={0.05} />
      </mesh>
      {/* Emerald baize felt surface at Y = 0.0 */}
      <mesh position={[0, -0.004, 0]} receiveShadow>
        <cylinderGeometry args={[0.74, 0.74, 0.01, 36]} />
        <meshStandardMaterial color="#124e33" roughness={0.82} metalness={0.0} />
      </mesh>
      {/* Central turned pedestal + cross legs down to Y = -0.66 */}
      <mesh position={[0, -0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.14, 0.62, 16]} />
        <meshStandardMaterial color="#231209" roughness={0.68} />
      </mesh>
      <mesh position={[0, -0.635, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.05, 0.14]} />
        <meshStandardMaterial color="#231209" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.635, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.05, 0.82]} />
        <meshStandardMaterial color="#231209" roughness={0.7} />
      </mesh>

      {/* 4 Wooden Pulpería Chairs (Seat Y = 0.43m above floor = -0.23m world) */}
      {CHAIR_TRANSFORMS.map((chair, idx) => (
        <group key={idx} position={chair.pos} rotation={[0, chair.rotY, 0]}>
          {/* Seat */}
          <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.035, 0.42]} />
            <meshStandardMaterial color="#2c170d" roughness={0.65} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.72, -0.19]} castShadow receiveShadow>
            <boxGeometry args={[0.40, 0.56, 0.035]} />
            <meshStandardMaterial color="#24120a" roughness={0.68} />
          </mesh>
          {/* 4 Legs */}
          {[
            [-0.17, 0.215, -0.17],
            [0.17, 0.215, -0.17],
            [-0.17, 0.215, 0.17],
            [0.17, 0.215, 0.17]
          ].map(([lx, ly, lz], lIdx) => (
            <mesh key={lIdx} position={[lx, ly, lz]} castShadow receiveShadow>
              <boxGeometry args={[0.04, 0.43, 0.04]} />
              <meshStandardMaterial color="#1f0f08" roughness={0.75} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

export const GameTable: React.FC = () => {
  const feltPbr = useMemo(() => createWornFeltTextureSet(512), []);
  const feltNormalScale = useMemo(() => new THREE.Vector2(0.45, 0.45), []);

  useEffect(() => {
    return () => {
      feltPbr.dispose();
    };
  }, [feltPbr]);

  return (
    <group position={[0, 0, 0]} name="SaloonGameTableAnchor">
      <TableErrorBoundary fallback={<FallbackPulperiaTable />}>
        <Suspense fallback={<FallbackPulperiaTable />}>
          <PulperiaTableModel />
        </Suspense>
      </TableErrorBoundary>

      {/* Worn emerald baize felt surface with vignette, cup stains and woven normal relief (LT-211) */}
      <mesh position={[0, 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.735, 64]} />
        <meshStandardMaterial
          map={feltPbr.map}
          normalMap={feltPbr.normalMap}
          normalScale={feltNormalScale}
          roughnessMap={feltPbr.roughnessMap}
          roughness={0.94}
          metalness={0.0}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Controlled contact shadow on tabletop felt for played cards and props */}
      <mesh position={[0, 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.75, 48]} />
        <shadowMaterial opacity={0.34} />
      </mesh>

      {/* Static baked floor contact shadow beneath table and chairs */}
      <ContactShadows
        position={[0, -0.658, 0]}
        opacity={0.38}
        scale={4.2}
        blur={2.1}
        far={1.2}
        frames={1}
        resolution={256}
        color="#050302"
      />
    </group>
  );
};
