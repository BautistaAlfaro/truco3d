"use client";

import React from "react";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useGameStore } from "../../store/game-store";

export const PostProcessingLayer: React.FC = () => {
  const graphicsSettings = useGameStore((s) => s.graphicsSettings);

  return (
    <EffectComposer multisampling={graphicsSettings.highQuality ? 4 : 0}>
      {/* Subtle warm incandescent bloom for overhead lamp & specular highlights */}
      <Bloom
        luminanceThreshold={0.7}
        luminanceSmoothing={0.3}
        intensity={graphicsSettings.bloom ? 0.45 : 0}
        mipmapBlur
      />

      {/* Subtle cinematic vignette on screen edges */}
      <Vignette
        eskil={false}
        offset={0.5}
        darkness={graphicsSettings.vignette ? 0.25 : 0}
      />

      {/* ACES Filmic Tone Mapping for rich cinematic contrast */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};
