"use client";

import React from "react";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

export const PostProcessingLayer: React.FC = () => {
  return (
    <EffectComposer multisampling={4}>
      {/* Subtle warm incandescent bloom for overhead lamp & specular highlights */}
      <Bloom
        luminanceThreshold={0.7}
        luminanceSmoothing={0.3}
        intensity={0.45}
        mipmapBlur
      />

      {/* Subtle cinematic vignette on screen edges */}
      <Vignette
        eskil={false}
        offset={0.5}
        darkness={0.25}
      />

      {/* ACES Filmic Tone Mapping for rich cinematic contrast */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
};
