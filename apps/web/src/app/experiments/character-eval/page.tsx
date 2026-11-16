"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  DonRenzoEvaluationStudio,
  EvalCameraView,
  EvalLightingMode,
  ShapeKeySettings
} from "../../../components/3d/evaluation/DonRenzoEvaluationStudio";

export default function CharacterEvaluationPage() {
  const [modelType, setModelType] = useState<"V2" | "V1">("V2");
  const [cameraView, setCameraView] = useState<EvalCameraView>("FRONT");
  const [lightingMode, setLightingMode] = useState<EvalLightingMode>("PULPERIA");
  const [isDeformationTestActive, setIsDeformationTestActive] = useState(false);
  const [isPlayingSittingAction, setIsPlayingSittingAction] = useState(true);
  const [isAutoCycleSeñasActive, setIsAutoCycleSeñasActive] = useState(false);

  const [shapeKeys, setShapeKeys] = useState<ShapeKeySettings>({
    wink_L: 0,
    brow_raise_both: 0,
    mouth_side_L: 0,
    mouth_side_R: 0,
    mouth_pout: 0,
    smirk: 0
  });

  const activeModelUrl =
    modelType === "V2" ? "/models/el_zorro_v2.glb" : "/models/el_zorro_prototype.glb";

  // Auto-Cycle Señas Demo
  const cycleIndex = useRef(0);
  useEffect(() => {
    if (!isAutoCycleSeñasActive) return;

    const señasSequence: (keyof ShapeKeySettings)[] = [
      "smirk",
      "wink_L",
      "brow_raise_both",
      "mouth_side_L",
      "mouth_side_R",
      "mouth_pout"
    ];

    const timer = setInterval(() => {
      const activeKey = señasSequence[cycleIndex.current % señasSequence.length];
      cycleIndex.current += 1;

      setShapeKeys({
        wink_L: activeKey === "wink_L" ? 1.0 : 0,
        brow_raise_both: activeKey === "brow_raise_both" ? 1.0 : 0,
        mouth_side_L: activeKey === "mouth_side_L" ? 1.0 : 0,
        mouth_side_R: activeKey === "mouth_side_R" ? 1.0 : 0,
        mouth_pout: activeKey === "mouth_pout" ? 1.0 : 0,
        smirk: activeKey === "smirk" ? 1.0 : 0
      });
    }, 1800);

    return () => clearInterval(timer);
  }, [isAutoCycleSeñasActive]);

  const handleShapeKeySlider = (key: keyof ShapeKeySettings, value: number) => {
    setIsAutoCycleSeñasActive(false);
    setShapeKeys((prev) => ({ ...prev, [key]: value }));
  };

  const resetAllSeñas = () => {
    setIsAutoCycleSeñasActive(false);
    setShapeKeys({
      wink_L: 0,
      brow_raise_both: 0,
      mouth_side_L: 0,
      mouth_side_R: 0,
      mouth_pout: 0,
      smirk: 0
    });
  };

  return (
    <div className="relative w-screen h-screen bg-[#070503] text-stone-200 overflow-hidden flex flex-col font-sans">
      {/* Top Header & Fast Model/Lighting Toggles */}
      <header className="h-16 px-6 bg-[#120a06]/95 border-b border-amber-900/30 flex items-center justify-between z-20 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <span className="text-xl font-serif font-bold text-amber-400 tracking-wide">
            LIAR'S TRUCO
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-950/80 border border-amber-700/40 text-amber-300 font-mono font-medium">
            LT-017 3D EVALUATION STUDIO
          </span>
        </div>

        {/* Core Model & Environment Toggles */}
        <div className="flex items-center gap-4">
          {/* V2 vs V1 Model Switcher */}
          <div className="flex items-center bg-[#1c110b] p-1 rounded-lg border border-amber-900/40">
            <button
              onClick={() => setModelType("V2")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                modelType === "V2"
                  ? "bg-amber-600 text-stone-950 shadow-md font-bold"
                  : "text-stone-400 hover:text-stone-200"
              }`}
            >
              Don Renzo V2 (Candidato)
            </button>
            <button
              onClick={() => setModelType("V1")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                modelType === "V1"
                  ? "bg-stone-700 text-stone-100 shadow-md font-bold"
                  : "text-stone-400 hover:text-stone-200"
              }`}
            >
              Don Renzo V1 (Fallback)
            </button>
          </div>

          {/* Lighting Mode Switcher */}
          <div className="flex items-center bg-[#1c110b] p-1 rounded-lg border border-amber-900/40">
            <button
              onClick={() => setLightingMode("PULPERIA")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                lightingMode === "PULPERIA"
                  ? "bg-amber-700/80 text-amber-100 border border-amber-500/50"
                  : "text-stone-400 hover:text-stone-200"
              }`}
            >
              Pulpería Noir
            </button>
            <button
              onClick={() => setLightingMode("STUDIO")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                lightingMode === "STUDIO"
                  ? "bg-sky-800/80 text-sky-100 border border-sky-500/50"
                  : "text-stone-400 hover:text-stone-200"
              }`}
            >
              Estudio 3-Point
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace (3D Viewport + Floating Control Panels) */}
      <div className="relative flex-1 w-full h-full">
        {/* Full-bleed 3D Canvas */}
        <DonRenzoEvaluationStudio
          modelUrl={activeModelUrl}
          activeView={cameraView}
          lightingMode={lightingMode}
          shapeKeys={shapeKeys}
          isDeformationTestActive={isDeformationTestActive}
          isPlayingSittingAction={isPlayingSittingAction}
        />

        {/* Left Side: Camera Perspective Controls */}
        <div className="absolute top-4 left-4 z-10 w-64 bg-[#140c07]/90 border border-amber-900/40 rounded-xl p-4 backdrop-blur-md shadow-2xl flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-amber-950">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500 font-mono">
              Encuadres de Cámara
            </span>
            <span className="text-[10px] text-stone-500 font-mono">OrbitControls On</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: "FRONT", label: "Frontal" },
              { id: "SIDE", label: "Perfil Lateral" },
              { id: "REAR", label: "Posterior" },
              { id: "FACE", label: "Primer Plano" }
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setCameraView(v.id as EvalCameraView)}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg text-left transition-all ${
                  cameraView === v.id
                    ? "bg-amber-600/30 text-amber-300 border border-amber-500/60 font-semibold"
                    : "bg-stone-900/60 text-stone-400 hover:bg-stone-800 hover:text-stone-200 border border-transparent"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-amber-950 flex flex-col gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 font-mono">
              POVs de Partida Real
            </span>
            {[
              { id: "POV1", label: "POV 1 (Jugador Frente a Mesa)", hint: "52° FOV" },
              { id: "POV2", label: "POV 2 (Saloon Completo)", hint: "48° FOV" },
              { id: "POV3", label: "POV 3 (Mesa Cenital / Acción)", hint: "55° FOV" }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setCameraView(p.id as EvalCameraView)}
                className={`px-2.5 py-1.5 text-xs rounded-lg flex items-center justify-between transition-all ${
                  cameraView === p.id
                    ? "bg-amber-600/30 text-amber-300 border border-amber-500/60 font-semibold"
                    : "bg-stone-900/60 text-stone-400 hover:bg-stone-800 hover:text-stone-200 border border-transparent"
                }`}
              >
                <span>{p.label}</span>
                <span className="text-[10px] opacity-60 font-mono">{p.hint}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Kinematics & Shape Keys Control Deck */}
        <div className="absolute top-4 right-4 z-10 w-80 max-h-[calc(100vh-6rem)] overflow-y-auto bg-[#140c07]/90 border border-amber-900/40 rounded-xl p-4 backdrop-blur-md shadow-2xl flex flex-col gap-4 text-xs">
          {/* Kinematic Stress & Rigging Test */}
          <div className="flex flex-col gap-2 pb-3 border-b border-amber-950">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-amber-500 font-mono">
                Rigging & Deformaciones
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono">
                17 Huesos
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-300">Prueba de Deformación (Sinusoidal)</span>
              <button
                onClick={() => setIsDeformationTestActive(!isDeformationTestActive)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  isDeformationTestActive
                    ? "bg-emerald-600 text-stone-950 shadow-md font-bold"
                    : "bg-stone-800 text-stone-400 hover:bg-stone-700 hover:text-stone-200"
                }`}
              >
                {isDeformationTestActive ? "Activo" : "Detenido"}
              </button>
            </div>
            <p className="text-[10px] text-stone-400 leading-tight">
              Testea rotación continua de cuello, cráneo, mandíbula, respiración de pecho, gestos de brazos y cola.
            </p>

            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-300">Clip "Sitting" (Idle en Silla)</span>
              <button
                onClick={() => setIsPlayingSittingAction(!isPlayingSittingAction)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  isPlayingSittingAction
                    ? "bg-amber-600 text-stone-950 shadow-md font-bold"
                    : "bg-stone-800 text-stone-400 hover:bg-stone-700 hover:text-stone-200"
                }`}
              >
                {isPlayingSittingAction ? "Reproduciendo" : "Pausado"}
              </button>
            </div>
          </div>

          {/* Canonical Truco Señas / Shape Keys */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-amber-500 font-mono">
                Señas de Truco & Shape Keys
              </span>
              <button
                onClick={() => setIsAutoCycleSeñasActive(!isAutoCycleSeñasActive)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                  isAutoCycleSeñasActive
                    ? "bg-amber-500 text-stone-950 font-bold"
                    : "bg-stone-800 text-amber-400 hover:bg-stone-700"
                }`}
              >
                {isAutoCycleSeñasActive ? "Auto Demo ON" : "Auto Demo"}
              </button>
            </div>

            {/* Sliders for each shape key */}
            {[
              { key: "smirk" as const, label: "Sonrisa Cínica / Bluff", card: "Expression" },
              { key: "wink_L" as const, label: "Guiño Ojo Izquierdo", card: "SignalType.WINK" },
              { key: "brow_raise_both" as const, label: "Cejas Levantadas", card: "SignalType.EYEBROWS" },
              { key: "mouth_side_L" as const, label: "Comisura Izquierda", card: "SignalType.MOUTH_LEFT" },
              { key: "mouth_side_R" as const, label: "Comisura Derecha", card: "SignalType.MOUTH_RIGHT" },
              { key: "mouth_pout" as const, label: "Trompa / Muzzle Purse", card: "Expression" }
            ].map(({ key, label, card }) => (
              <div key={key} className="flex flex-col gap-1 bg-stone-900/40 p-2 rounded-lg border border-amber-950/40">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-stone-300">{label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-amber-950 text-amber-300 rounded font-mono">
                    {card}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={shapeKeys[key]}
                    onChange={(e) => handleShapeKeySlider(key, parseFloat(e.target.value))}
                    className="flex-1 accent-amber-500 h-1.5 bg-stone-700 rounded-lg cursor-pointer"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-stone-400">
                    {Math.round(shapeKeys[key] * 100)}%
                  </span>
                </div>
              </div>
            ))}

            <button
              onClick={resetAllSeñas}
              className="mt-1 py-1.5 px-3 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg text-center font-medium transition-colors"
            >
              Restablecer Expresiones a Cero
            </button>
          </div>

          {/* Model Statistics Footer */}
          <div className="mt-2 pt-3 border-t border-amber-950 text-[10px] font-mono text-stone-400 flex flex-col gap-1">
            <div className="flex justify-between">
              <span>Triángulos:</span>
              <span className="text-amber-400 font-bold">{modelType === "V2" ? "7.684 tris" : "4.120 tris"}</span>
            </div>
            <div className="flex justify-between">
              <span>Vértices:</span>
              <span className="text-amber-400">{modelType === "V2" ? "4.102 verts" : "2.840 verts"}</span>
            </div>
            <div className="flex justify-between">
              <span>Peso GLB:</span>
              <span className="text-emerald-400">{modelType === "V2" ? "412 KB" : "546 KB"}</span>
            </div>
            <div className="flex justify-between">
              <span>Shape Keys:</span>
              <span className="text-amber-400">{modelType === "V2" ? "6 Canonical Señas" : "5 Primitivas"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
