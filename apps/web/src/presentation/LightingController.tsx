"use client";

import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { presentationBus } from "./presentation-bus";

export type LightingMood =
  | "NORMAL"
  | "ENVIDO"
  | "TRUCO"
  | "RETRUCO"
  | "VALE_CUATRO"
  | "PUNISHMENT"
  | "WIN"
  | "LOSE";

const BASE_AMBIENT = 0.28;
const BASE_SPOT = 4.6;

export const LightingController: React.FC = () => {
  const currentMood = useRef<LightingMood>("NORMAL");
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);

  const targetAmbientIntensity = useRef(BASE_AMBIENT);
  const targetSpotIntensity = useRef(BASE_SPOT);
  const targetSpotAngle = useRef(1.05);
  const targetSpotPenumbra = useRef(0.55);
  const targetSpotColor = useRef(new THREE.Color("#ffcf7a"));

  // Lamp flicker & transient surge timers
  const flickerUntil = useRef(0);
  const transientResetUntil = useRef(0);

  useEffect(() => {
    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.level === "vale_cuatro") {
        currentMood.current = "VALE_CUATRO";
        targetAmbientIntensity.current = 0.14;
        targetSpotIntensity.current = 6.5;
        targetSpotAngle.current = 0.82;
        targetSpotPenumbra.current = 0.32;
        targetSpotColor.current.set("#fca5a5");
        flickerUntil.current = performance.now() + 450;
      } else if (data.level === "retruco") {
        currentMood.current = "RETRUCO";
        targetAmbientIntensity.current = 0.20;
        targetSpotIntensity.current = 5.4;
        targetSpotAngle.current = 0.94;
        targetSpotPenumbra.current = 0.42;
        targetSpotColor.current.set("#fde047");
      } else {
        currentMood.current = "TRUCO";
        targetAmbientIntensity.current = 0.24;
        targetSpotIntensity.current = 4.8;
        targetSpotAngle.current = 1.0;
        targetSpotPenumbra.current = 0.48;
        targetSpotColor.current.set("#ffd68a");
      }
    });

    const unsubEnvido = presentationBus.on("ENVIDO_CALLED", () => {
      currentMood.current = "ENVIDO";
      targetAmbientIntensity.current = 0.32;
      targetSpotIntensity.current = 5.0;
      targetSpotAngle.current = 1.12;
      targetSpotPenumbra.current = 0.58;
      targetSpotColor.current.set("#ffcf7a");
      transientResetUntil.current = performance.now() + 1500;
    });

    const unsubPunish = presentationBus.on("PUNISHMENT_TRIGGERED", () => {
      currentMood.current = "PUNISHMENT";
      targetAmbientIntensity.current = 0.12;
      targetSpotIntensity.current = 7.5;
      targetSpotAngle.current = 0.62;
      targetSpotPenumbra.current = 0.22;
      targetSpotColor.current.set("#f1f5f9");
    });

    const unsubRound = presentationBus.on("ROUND_STARTED", () => {
      currentMood.current = "NORMAL";
      targetAmbientIntensity.current = BASE_AMBIENT;
      targetSpotIntensity.current = BASE_SPOT;
      targetSpotAngle.current = 1.05;
      targetSpotPenumbra.current = 0.55;
      targetSpotColor.current.set("#ffcf7a");
    });

    const unsubMatch = presentationBus.on("MATCH_OUTCOME", (data) => {
      const isWinner = data.winnerTeamId === "team_a";
      currentMood.current = isWinner ? "WIN" : "LOSE";
      targetAmbientIntensity.current = isWinner ? 0.32 : 0.18;
      targetSpotIntensity.current = isWinner ? 5.2 : 2.8;
      targetSpotAngle.current = isWinner ? 1.15 : 0.95;
      targetSpotPenumbra.current = 0.55;
      targetSpotColor.current.set(isWinner ? "#ffcf7a" : "#64748b");
    });

    return () => {
      unsubTruco();
      unsubEnvido();
      unsubPunish();
      unsubRound();
      unsubMatch();
    };
  }, []);

  useFrame((_, delta) => {
    const now = performance.now();
    const lerpRate = Math.min(1, delta * 4.5);

    if (transientResetUntil.current > 0 && now > transientResetUntil.current) {
      transientResetUntil.current = 0;
      currentMood.current = "NORMAL";
      targetAmbientIntensity.current = BASE_AMBIENT;
      targetSpotIntensity.current = BASE_SPOT;
      targetSpotAngle.current = 1.05;
      targetSpotPenumbra.current = 0.55;
      targetSpotColor.current.set("#ffcf7a");
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        targetAmbientIntensity.current,
        lerpRate
      );
    }

    if (spotLightRef.current) {
      const isFlickering = flickerUntil.current > 0 && now < flickerUntil.current;
      const flickerFactor = isFlickering ? (Math.random() > 0.35 ? 1.0 : 0.18) : 1.0;

      spotLightRef.current.intensity = THREE.MathUtils.lerp(
        spotLightRef.current.intensity,
        targetSpotIntensity.current * flickerFactor,
        isFlickering ? 0.85 : lerpRate
      );
      spotLightRef.current.angle = THREE.MathUtils.lerp(
        spotLightRef.current.angle,
        targetSpotAngle.current,
        lerpRate
      );
      spotLightRef.current.penumbra = THREE.MathUtils.lerp(
        spotLightRef.current.penumbra,
        targetSpotPenumbra.current,
        lerpRate
      );
      spotLightRef.current.color.lerp(targetSpotColor.current, lerpRate);
    }
  });

  return (
    <group>
      {/* Sole Scene Ambient Fill Light (neutral twilight so warm kerosene & cool moonlight separate cleanly) */}
      <ambientLight ref={ambientLightRef} intensity={BASE_AMBIENT} color="#dce2f0" />

      {/* Main Overhead Kerosene Lantern Spotlight (Positioned just below table lantern shade at Y=1.64m; sole shadow caster) */}
      <spotLight
        ref={spotLightRef}
        position={[0, 1.60, 0]}
        target-position={[0, 0, 0]}
        color="#ffcf7a"
        intensity={BASE_SPOT}
        angle={1.15}
        penumbra={0.55}
        distance={10}
        decay={1.4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />

      {/* Cool Nocturnal Moonlight Rim from Windows */}
      <directionalLight
        position={[-4.5, 3.2, -3.5]}
        color="#6488c8"
        intensity={1.05}
      />

      {/* Soft Shadowless Rim Light behind the bar to separate character silhouettes */}
      <directionalLight
        position={[0.5, 2.2, -3.2]}
        color="#7a98c8"
        intensity={0.65}
      />

      {/* Subtle Warm Key Fill from South-East to keep Don Renzo's face, eyes & cards crisp */}
      <directionalLight
        position={[1.8, 1.9, 2.6]}
        color="#ffe8c2"
        intensity={0.48}
      />
    </group>
  );
};
