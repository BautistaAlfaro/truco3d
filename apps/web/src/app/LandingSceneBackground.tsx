"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { debugTelemetryEnabled } from "../lib/noir-landing";
import { useGameStore } from "../store/game-store";

const GameScene = dynamic(
  () => import("../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export function LandingSceneBackground() {
  const [debug, setDebug] = useState(false);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);

  useEffect(() => {
    setCurrentScreen("LANDING");
    setDebug(debugTelemetryEnabled(window.location.search));
  }, [setCurrentScreen]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#050505]"
    >
      <img src="/launch/hero-pulperia.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
      {reduceMotion === false && <GameScene showTelemetry={debug} />}
      {/* Left-to-right black fade + subtle bottom vignette so foreground glass reads crisply */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45" />
    </div>
  );
}
