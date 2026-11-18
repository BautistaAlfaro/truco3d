"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { useGameStore } from "../store/game-store";

const GameScene = dynamic(
  () => import("../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export function LandingSceneBackground() {
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);

  useEffect(() => {
    setCurrentScreen("LANDING");
  }, [setCurrentScreen]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#050505]"
    >
      <GameScene />
      {/* Left-to-right black fade + subtle bottom vignette so foreground glass reads crisply */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45" />
    </div>
  );
}
