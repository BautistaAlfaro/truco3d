"use client";

import React, { useRef, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

const ARMS_MODEL_PATH = "/models/psx_first_person_arms.glb";
useGLTF.preload(ARMS_MODEL_PATH);

interface FirstPersonArmsProps {
  isDragging?: boolean;
}

export const FirstPersonArms: React.FC<FirstPersonArmsProps> = ({ isDragging = false }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(ARMS_MODEL_PATH);

  const clonedScene = useMemo(() => {
    const clone = skeletonClone(scene);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    const idleAction = actions["ArmsRig|relax"] || actions["ArmsRig|guard_idle"] || actions[Object.keys(actions)[0]];
    if (idleAction) {
      idleAction.reset().fadeIn(0.3).play();
    }
    return () => {
      idleAction?.fadeOut(0.3);
    };
  }, [actions]);

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.getElapsedTime();
      // Subtle natural breathing sway on first-person arms
      groupRef.current.position.y = -0.32 + Math.sin(t * 1.6) * 0.003;
      groupRef.current.position.x = Math.cos(t * 0.8) * 0.002;
      groupRef.current.rotation.z = Math.sin(t * 0.8) * 0.002;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, -0.32, -0.04]}
      rotation={[0.15, 0, 0]}
      scale={[0.22, 0.22, 0.22]}
    >
      <primitive object={clonedScene} />
    </group>
  );
};
