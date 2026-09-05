"use client";

import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { presentationBus } from "./presentation-bus";

export type LightingMood = "NORMAL" | "ENVIDO" | "TRUCO" | "RETRUCO" | "VALE_CUATRO" | "WIN" | "LOSE";

export const LightingController: React.FC = () => {
  const currentMood = useRef<LightingMood>("NORMAL");
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);

  const targetAmbientIntensity = useRef(1.5);
  const targetSpotIntensity = useRef(6.0);
  const targetSpotColor = useRef(new THREE.Color("#fef3c7"));

  // Lamp flicker & Envido surge timers
  const flickerUntil = useRef(0);
  const envidoResetUntil = useRef(0);

  useEffect(() => {
    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.level === "vale_cuatro") {
        currentMood.current = "VALE_CUATRO";
        targetAmbientIntensity.current = 0.5;
        targetSpotIntensity.current = 9.0;
        targetSpotColor.current.set("#fca5a5"); // Dramatic amber-crimson rim
        // Trigger incandescent bulb flicker for 450ms
        flickerUntil.current = performance.now() + 450;
      } else if (data.level === "retruco") {
        currentMood.current = "RETRUCO";
        targetAmbientIntensity.current = 0.9;
        targetSpotIntensity.current = 7.4;
        targetSpotColor.current.set("#fde047");
      } else {
        currentMood.current = "TRUCO";
        targetAmbientIntensity.current = 1.1;
        targetSpotIntensity.current = 6.8;
        targetSpotColor.current.set("#fde68a");
      }
    });

    const unsubEnvido = presentationBus.on("ENVIDO_CALLED", () => {
      currentMood.current = "ENVIDO";
      targetAmbientIntensity.current = 1.9;
      targetSpotIntensity.current = 7.6;
      targetSpotColor.current.set("#fed7aa"); // Warm golden acoustic surge
      envidoResetUntil.current = performance.now() + 1500;
    });

    const unsubRound = presentationBus.on("ROUND_STARTED", () => {
      currentMood.current = "NORMAL";
      targetAmbientIntensity.current = 1.5;
      targetSpotIntensity.current = 6.0;
      targetSpotColor.current.set("#fef3c7");
    });

    const unsubMatch = presentationBus.on("MATCH_OUTCOME", (data) => {
      const isWinner = data.winnerTeamId === "team_a";
      currentMood.current = isWinner ? "WIN" : "LOSE";
      targetAmbientIntensity.current = isWinner ? 1.8 : 0.8;
      targetSpotIntensity.current = isWinner ? 7.5 : 4.0;
      targetSpotColor.current.set(isWinner ? "#fef08a" : "#94a3b8");
    });

    return () => {
      unsubTruco();
      unsubEnvido();
      unsubRound();
      unsubMatch();
    };
  }, []);

  useFrame((_, delta) => {
    const now = performance.now();
    const lerpRate = Math.min(1, delta * 4.5);

    // Reset transient Envido surge back to normal
    if (envidoResetUntil.current > 0 && now > envidoResetUntil.current) {
      envidoResetUntil.current = 0;
      currentMood.current = "NORMAL";
      targetAmbientIntensity.current = 1.5;
      targetSpotIntensity.current = 6.0;
      targetSpotColor.current.set("#fef3c7");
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
      const flickerFactor = isFlickering ? (Math.random() > 0.35 ? 1.0 : 0.2) : 1.0;

      spotLightRef.current.intensity = THREE.MathUtils.lerp(
        spotLightRef.current.intensity,
        targetSpotIntensity.current * flickerFactor,
        isFlickering ? 0.85 : lerpRate
      );
      spotLightRef.current.color.lerp(targetSpotColor.current, lerpRate);
    }
  });

  return (
    <group>
      {/* Dynamic Ambient Fill Light */}
      <ambientLight ref={ambientLightRef} intensity={1.5} color="#fff1e0" />

      {/* Main Overhead Conical Spotlight */}
      <spotLight
        ref={spotLightRef}
        position={[0, 4.3, 0]}
        target-position={[0, -0.3, 0]}
        color="#fef3c7"
        intensity={6.0}
        angle={1.1}
        penumbra={0.45}
        distance={16}
        decay={1.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0001}
      />
    </group>
  );
};
