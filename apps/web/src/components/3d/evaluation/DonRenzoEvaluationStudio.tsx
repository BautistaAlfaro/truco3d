"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GameTable } from "../GameTable";
import { DustMotes } from "../environment/DustMotes";

export type EvalCameraView = "FRONT" | "SIDE" | "REAR" | "FACE" | "POV1" | "POV2" | "POV3";
export type EvalLightingMode = "PULPERIA" | "STUDIO";

export interface ShapeKeySettings {
  wink_L: number;
  brow_raise_both: number;
  mouth_side_L: number;
  mouth_side_R: number;
  mouth_pout: number;
  smirk: number;
}

const CAMERA_VIEW_PRESETS: Record<
  EvalCameraView,
  { position: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  FRONT: { position: [0, 0.45, 1.25], target: [0, 0.45, -0.75], fov: 45 },
  SIDE: { position: [1.65, 0.45, -0.75], target: [0, 0.45, -0.75], fov: 45 },
  REAR: { position: [0, 0.45, -2.45], target: [0, 0.45, -0.75], fov: 45 },
  FACE: { position: [0, 1.06, 0.02], target: [0, 1.00, -0.75], fov: 38 },
  POV1: { position: [0, 0.42, 0.96], target: [0, 0.36, -0.75], fov: 56 },
  POV2: { position: [-3.2, 2.2, 3.2], target: [0, 0.35, -0.75], fov: 48 },
  POV3: { position: [0, 1.85, 0.05], target: [0, 0.10, -0.55], fov: 55 }
};

interface EvaluatorModelProps {
  modelUrl: string;
  shapeKeys: ShapeKeySettings;
  isDeformationTestActive: boolean;
  isPlayingSittingAction: boolean;
}

const EvaluatorModelRenderer: React.FC<EvaluatorModelProps> = ({
  modelUrl,
  shapeKeys,
  isDeformationTestActive,
  isPlayingSittingAction
}) => {
  const { scene, animations } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const { actions, mixer } = useAnimations(animations, groupRef);

  // Deep clone scene for clean evaluation isolation
  const clonedScene = useMemo(() => {
    scene.updateMatrixWorld(true);
    const clone = skeletonClone(scene);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
    });
    return clone;
  }, [scene]);

  // Bone references for kinematic deformation test
  const bonesRef = useRef<{
    head: THREE.Bone | null;
    chest: THREE.Bone | null;
    jaw: THREE.Bone | null;
    leftUpperArm: THREE.Bone | null;
    rightUpperArm: THREE.Bone | null;
    leftHand: THREE.Bone | null;
    rightHand: THREE.Bone | null;
    tail_tip: THREE.Bone | null;
  }>({
    head: null,
    chest: null,
    jaw: null,
    leftUpperArm: null,
    rightUpperArm: null,
    leftHand: null,
    rightHand: null,
    tail_tip: null
  });

  // Collect morph target meshes
  const morphMeshes = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    bonesRef.current = {
      head: null,
      chest: null,
      jaw: null,
      leftUpperArm: null,
      rightUpperArm: null,
      leftHand: null,
      rightHand: null,
      tail_tip: null
    };
    morphMeshes.current = [];

    clonedScene.traverse((obj) => {
      const bone = obj as THREE.Bone;
      if (bone.isBone) {
        const name = bone.name.toLowerCase();
        if (name === "head") bonesRef.current.head = bone;
        else if (name === "chest") bonesRef.current.chest = bone;
        else if (name === "jaw") bonesRef.current.jaw = bone;
        else if (name.includes("leftupperarm") || name.includes("upperarm_l")) bonesRef.current.leftUpperArm = bone;
        else if (name.includes("rightupperarm") || name.includes("upperarm_r")) bonesRef.current.rightUpperArm = bone;
        else if (name.includes("lefthand") || name.includes("hand_l")) bonesRef.current.leftHand = bone;
        else if (name.includes("righthand") || name.includes("hand_r")) bonesRef.current.rightHand = bone;
        else if (name.includes("tail_tip") || name.includes("tail.002")) bonesRef.current.tail_tip = bone;
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          morphMeshes.current.push(mesh);
        }
      }
    });
  }, [clonedScene]);

  // Handle embedded Sitting animation
  useEffect(() => {
    const sitAction = actions["Sitting"] || Object.values(actions)[0];
    if (sitAction) {
      if (isPlayingSittingAction) {
        sitAction.reset().fadeIn(0.3).play();
      } else {
        sitAction.fadeOut(0.3);
      }
    }
  }, [actions, isPlayingSittingAction]);

  useFrame((state, delta) => {
    // 1. Update Morph Targets / Shape Keys smoothly
    morphMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (!dict || !influences) return;

      Object.entries(shapeKeys).forEach(([keyName, targetValue]) => {
        const idx = dict[keyName];
        if (idx !== undefined) {
          influences[idx] = THREE.MathUtils.lerp(influences[idx] ?? 0, targetValue, delta * 8);
        }
      });
    });

    // 2. Kinematic Deformation Stress Test (if active)
    if (isDeformationTestActive) {
      const t = state.clock.getElapsedTime();
      const b = bonesRef.current;

      if (b.head) {
        // Natural look-around, nod and tilt to inspect neck/jaw skinning
        b.head.rotation.x = Math.sin(t * 1.5) * 0.12;
        b.head.rotation.y = Math.cos(t * 1.2) * 0.22;
        b.head.rotation.z = Math.sin(t * 0.8) * 0.08;
      }

      if (b.chest) {
        // Deep breathing expansion to verify vest & lengue stretching
        b.chest.rotation.x = Math.sin(t * 2.0) * 0.04;
      }

      if (b.jaw) {
        // Jaw articulation check
        b.jaw.rotation.x = (Math.sin(t * 3.0) + 1.0) * 0.06;
      }

      if (b.leftUpperArm) {
        // Card fan presentation gesture
        b.leftUpperArm.rotation.z = Math.sin(t * 1.4) * 0.10;
        b.leftUpperArm.rotation.y = Math.cos(t * 1.1) * 0.08;
      }

      if (b.rightUpperArm && b.rightHand) {
        // Table tapping / finger flex
        b.rightUpperArm.rotation.x = Math.sin(t * 2.2) * 0.06;
        b.rightHand.rotation.x = Math.sin(t * 4.0) * 0.08;
      }

      if (b.tail_tip) {
        // Organic tail swish
        b.tail_tip.rotation.y = Math.sin(t * 2.5) * 0.35;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, -0.75]} rotation={[0, Math.PI, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
};

// Smooth Camera Controller responding to View Presets
const CameraRig: React.FC<{ activeView: EvalCameraView }> = ({ activeView }) => {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    const preset = CAMERA_VIEW_PRESETS[activeView];
    if (preset) {
      camera.position.set(...preset.position);
      camera.lookAt(...preset.target);
      if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
        const pCam = camera as THREE.PerspectiveCamera;
        pCam.fov = preset.fov;
        pCam.updateProjectionMatrix();
      }
      if (controlsRef.current) {
        controlsRef.current.target.set(...preset.target);
        controlsRef.current.update();
      }
    }
  }, [activeView, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableZoom={true}
      maxPolarAngle={Math.PI / 2.02}
      dampingFactor={0.08}
    />
  );
};

export const DonRenzoEvaluationStudio: React.FC<{
  modelUrl: string;
  activeView: EvalCameraView;
  lightingMode: EvalLightingMode;
  shapeKeys: ShapeKeySettings;
  isDeformationTestActive: boolean;
  isPlayingSittingAction: boolean;
}> = ({
  modelUrl,
  activeView,
  lightingMode,
  shapeKeys,
  isDeformationTestActive,
  isPlayingSittingAction
}) => {
  return (
    <div className="relative w-full h-full bg-[#090604] overflow-hidden select-none">
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        camera={{ position: [0, 0.45, 1.75], fov: 45 }}
      >
        <CameraRig activeView={activeView} />

        {/* Dynamic Lighting Setup based on LightingMode */}
        {lightingMode === "PULPERIA" ? (
          <group name="Pulperia_Noir_Lighting">
            {/* Atmospheric Low Ambient Fill */}
            <ambientLight intensity={0.22} color="#1e1b4b" />

            {/* Overhead Table Conical Spotlight with Shadow */}
            <spotLight
              position={[0, 3.8, -0.75]}
              target-position={[0, 0.45, -0.75]}
              color="#fef3c7"
              intensity={7.8}
              angle={0.95}
              penumbra={0.35}
              distance={12}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-bias={-0.0001}
            />

            {/* Cool Moonlight Rim from Window */}
            <directionalLight
              position={[-4.5, 3.0, -3.5]}
              color="#60a5fa"
              intensity={1.1}
            />

            {/* Soft Warm Face Fill */}
            <pointLight position={[0.4, 1.2, 0.2]} color="#fed7aa" intensity={1.6} distance={4} />

            {/* Floating Dust Motes */}
            <DustMotes />

            {/* Authentic Pulpería Card Table & Stool */}
            <GameTable />
          </group>
        ) : (
          <group name="Studio_Inspection_Lighting">
            {/* Neutral Balanced Studio 3-Point Light */}
            <ambientLight intensity={0.7} color="#ffffff" />
            <directionalLight position={[2, 3, 2]} intensity={2.2} color="#ffffff" castShadow />
            <directionalLight position={[-2, 2, -2]} intensity={1.2} color="#94a3b8" />
            <directionalLight position={[0, -2, 2]} intensity={0.4} color="#64748b" />

            {/* Studio Inspection Pedestal */}
            <mesh position={[0, -0.05, -0.75]} receiveShadow>
              <cylinderGeometry args={[1.1, 1.2, 0.1, 36]} />
              <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.2} />
            </mesh>

            {/* Floor Grid Marker */}
            <gridHelper args={[8, 16, "#d97706", "#27272a"]} position={[0, 0, -0.75]} />
          </group>
        )}

        {/* 3D Model with Suspense Fallback */}
        <Suspense
          fallback={
            <mesh position={[0, 0.45, -0.75]}>
              <boxGeometry args={[0.4, 0.8, 0.4]} />
              <meshStandardMaterial color="#d97706" wireframe />
            </mesh>
          }
        >
          <EvaluatorModelRenderer
            modelUrl={modelUrl}
            shapeKeys={shapeKeys}
            isDeformationTestActive={isDeformationTestActive}
            isPlayingSittingAction={isPlayingSittingAction}
          />
        </Suspense>
      </Canvas>
    </div>
  );
};
