"use client";

import React, { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Shield, Sparkles, Flame, Eye, Check, KeyRound, Compass, Info } from "lucide-react";
import { usePulperiaRovingFocus } from "./usePulperiaRovingFocus";
import { GLBCharacterLoader } from "../../3d/characters/GLBCharacterLoader";

export interface PulperiaCharacter {
  id: string;
  name: string;
  moniker: string;
  role: string;
  quote: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  modelUrl?: string;
  hasRealGLB: boolean;
  traits: string[];
  attributes: {
    astucia: number;
    audacia: number;
    paciencia: number;
  };
}

export const PULPERIA_CHARACTERS: PulperiaCharacter[] = [
  {
    id: "el_zorro",
    name: "Don Renzo Aguilera",
    moniker: "El Zorro",
    role: "Tahúr de Arrabal",
    quote: "«En la mesa del Truco, el naipe obedece a la mirada, no a la mano.»",
    description: "Astuto, cerebral y con nervios de acero. Maestro de las señas disimuladas y el engaño fino en duelos mano a mano.",
    primaryColor: "#9a3412",
    accentColor: "#fbbf24",
    modelUrl: "/models/el_zorro_v2.glb",
    hasRealGLB: true,
    traits: ["Engaño Fino", "Lectura Ocular", "Sangre Fría"],
    attributes: { astucia: 95, audacia: 80, paciencia: 90 }
  },
  {
    id: "el_carpincho",
    name: "Don Severo Morales",
    moniker: "El Carpincho",
    role: "Patrón de las Islas",
    quote: "«El río siempre corre, pero la piedra nunca se apura.»",
    description: "Inmutable y paciente como las barrancas del Paraná. Imbatible en los tantos de Envido y pilar de lealtad en partidas en pareja.",
    primaryColor: "#78350f",
    accentColor: "#a3e635",
    hasRealGLB: false,
    traits: ["Paciencia Férrea", "Envido Letal", "Lealtad Ciega"],
    attributes: { astucia: 75, audacia: 60, paciencia: 98 }
  },
  {
    id: "el_yaguarete",
    name: "Mateo Luna",
    moniker: "El Yaguareté",
    role: "Matón de la Ribera",
    quote: "«El que no arriesga el pellejo no merece cantar retruco.»",
    description: "Impulsivo, feroz y amenazante. Presiona con envidos altos, retrucos temerarios y desafía la ruleta rusa sin pestañear.",
    primaryColor: "#ca8a04",
    accentColor: "#f97316",
    hasRealGLB: false,
    traits: ["Apriete Feroz", "Falta Envido", "Ruleta Temeraria"],
    attributes: { astucia: 70, audacia: 98, paciencia: 50 }
  },
  {
    id: "la_lechuza",
    name: "Doña Clara Varela",
    moniker: "La Lechuza",
    role: "Pitonisa del Saloon",
    quote: "«La noche no guarda secretos para quien sabe escuchar las sombras.»",
    description: "Silenciosa y observadora. Anticipa los cantos rivales, intercepta señas cruzadas y ejecuta jugadas quirúrgicas en la tercera baza.",
    primaryColor: "#475569",
    accentColor: "#38bdf8",
    hasRealGLB: false,
    traits: ["Visión Panorámica", "Señas Ocultas", "Baza Quirúrgica"],
    attributes: { astucia: 92, audacia: 70, paciencia: 88 }
  }
];

// Miniature 3D Saloon Pedestal inside the Character Selector Viewport
const PedestalPreview: React.FC<{ character: PulperiaCharacter }> = ({ character }) => {
  return (
    <>
      <ambientLight intensity={0.55} color="#fed7aa" />
      <pointLight position={[0, 2.5, 1.8]} intensity={18} color="#fef08a" distance={8} />
      <pointLight position={[-1.5, 1.2, -1.2]} intensity={6} color="#38bdf8" distance={6} />

      {/* Rustic Wooden Tavern Pedestal */}
      <mesh position={[0, -0.68, 0]} receiveShadow>
        <cylinderGeometry args={[0.75, 0.82, 0.12, 32]} />
        <meshStandardMaterial color="#271307" roughness={0.7} />
      </mesh>
      {/* Polished Brass Inlay Rim */}
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.76, 0.76, 0.02, 32]} />
        <meshStandardMaterial color="#854d0e" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* 3D Character Model */}
      <group position={[0, -0.62, 0]}>
        <Suspense fallback={null}>
          {character.hasRealGLB && character.modelUrl ? (
            <GLBCharacterLoader
              character={character.id}
              displayName={character.name}
              isCurrentTurn={true}
              activeSignal={null}
              look={{ row: 1, col: 1 }}
              cardCount={3}
              position={[0, 0, 0]}
              rotation={[0, 0, 0]}
              modelUrl={character.modelUrl}
            />
          ) : (
            // Stylized Procedural Silhouette for characters pending 3D production
            <group position={[0, 0.45, 0]}>
              <mesh position={[0, 0.45, 0]}>
                <sphereGeometry args={[0.26, 24, 24]} />
                <meshStandardMaterial color={character.primaryColor} roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.22, 0.3, 0.65, 20]} />
                <meshStandardMaterial color="#1e1b18" roughness={0.7} />
              </mesh>
              <pointLight position={[0, 0.8, 0.4]} intensity={3} color={character.accentColor} />
            </group>
          )}
        </Suspense>
      </group>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 2.1}
        autoRotate={true}
        autoRotateSpeed={1.2}
      />
    </>
  );
};

export const PulperiaCharacterSelector: React.FC<{
  onSelectCharacter?: (char: PulperiaCharacter) => void;
}> = ({ onSelectCharacter }) => {
  const { selectedId, focusedId, getItemProps, groupProps, selectItem } =
    usePulperiaRovingFocus<PulperiaCharacter>({
      items: PULPERIA_CHARACTERS,
      initialSelectedId: "el_zorro",
      orientation: "both",
      loop: true,
      onSelect: (item) => {
        onSelectCharacter?.(item);
      }
    });

  const selectedChar =
    PULPERIA_CHARACTERS.find((c) => c.id === selectedId) || PULPERIA_CHARACTERS[0];

  return (
    <div className="w-full max-w-6xl mx-auto p-4 sm:p-6 bg-gradient-to-b from-stone-950 via-slate-950 to-stone-950 text-slate-100 rounded-3xl border border-amber-900/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] font-sans select-none backdrop-blur-xl">
      {/* Header — Chiaroscuro Pulpería Noir */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-amber-800/30 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Compass className="w-4 h-4 text-amber-500 animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest text-amber-400 uppercase font-bold">
              Pulpería Noir · Protocolo UI SDK
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-black tracking-wide text-amber-100 drop-shadow-md">
            Elenco de Arrabal
          </h1>
          <p className="text-xs text-stone-400 mt-0.5">
            Comportamiento accesible sin dependencias (WAI-ARIA Roving Focus · Navegación por flechas)
          </p>
        </div>

        {/* Keyboard navigation hint */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-900/80 border border-amber-800/40 rounded-xl text-[11px] font-mono text-amber-300/80 shadow-inner">
          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
          <span>[↑][↓][←][→] Moverse · [Enter] Elegir</span>
        </div>
      </div>

      {/* Main Grid: Left Roster & Right 3D Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
        {/* Left Column: 4 Characters Cards (Roving Focus Radio Group) */}
        <div
          {...groupProps}
          className="lg:col-span-7 space-y-3 focus:outline-none"
        >
          {PULPERIA_CHARACTERS.map((char) => {
            const itemProps = getItemProps(char);
            const isSelected = selectedId === char.id;
            const isFocused = focusedId === char.id;

            return (
              <div
                key={char.id}
                {...itemProps}
                className={`relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left overflow-hidden group ${
                  isSelected
                    ? "bg-gradient-to-r from-amber-950/70 via-stone-900/90 to-amber-950/40 border-amber-500 shadow-[0_0_24px_rgba(245,158,11,0.22)] scale-[1.01]"
                    : "bg-stone-900/50 hover:bg-stone-900/80 border-stone-800/80 hover:border-amber-700/50"
                } ${
                  isFocused
                    ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-stone-950"
                    : "focus:outline-none"
                }`}
              >
                {/* Left Accent Color Stripe */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-1.5 transition-all duration-300"
                  style={{
                    backgroundColor: isSelected ? char.accentColor : "transparent"
                  }}
                />

                <div className="flex items-start justify-between pl-2">
                  <div className="flex items-center gap-3.5">
                    {/* Character Avatar Orb */}
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-serif font-black text-lg text-white shadow-lg border border-amber-500/40 transition-transform group-hover:scale-105"
                      style={{ backgroundColor: char.primaryColor }}
                    >
                      {char.moniker[3] || char.moniker[0]}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-bold text-base text-stone-100 group-hover:text-amber-200 transition-colors">
                          {char.name}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {char.moniker}
                        </span>
                      </div>
                      <p className="text-xs text-amber-500/90 font-medium">
                        {char.role}
                      </p>
                    </div>
                  </div>

                  {/* Selection Seal Badge */}
                  <div className="flex items-center">
                    {isSelected ? (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-stone-950 shadow-md animate-in zoom-in-50 duration-200">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full border border-stone-700 group-hover:border-amber-600 transition-colors" />
                    )}
                  </div>
                </div>

                {/* Traits & Bio Preview */}
                <div className="mt-3 pl-2 flex flex-wrap gap-1.5">
                  {char.traits.map((trait, tIdx) => (
                    <span
                      key={tIdx}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-stone-950/70 text-stone-300 border border-stone-800"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Character Inspection Dossier & 3D Interactive Viewport */}
        <div className="lg:col-span-5 bg-stone-900/40 border border-amber-900/30 rounded-2xl p-5 flex flex-col justify-between shadow-inner">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-amber-800/30">
              <span className="text-xs font-mono font-bold tracking-widest text-amber-400 uppercase">
                Ficha de Saloon
              </span>
              <span className="text-[10px] font-mono text-stone-400">
                {selectedChar.hasRealGLB ? "Modelo 3D Activo" : "En Producción M6"}
              </span>
            </div>

            {/* 3D Real-time Mini Viewport */}
            <div className="relative w-full h-56 rounded-xl overflow-hidden bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950 border border-amber-800/40 my-4 shadow-2xl">
              <Canvas
                shadows
                camera={{ position: [0, 0.45, 1.8], fov: 38 }}
                gl={{ antialias: true }}
              >
                <PedestalPreview character={selectedChar} />
              </Canvas>

              {/* Viewport Overlay Controls Hint */}
              <div className="absolute bottom-2 left-2 text-[9px] font-mono bg-stone-950/80 px-2 py-1 rounded text-stone-400 border border-stone-800/80 pointer-events-none">
                Rotación 360° interactiva
              </div>
            </div>

            {/* Quote */}
            <blockquote className="text-xs italic text-amber-200/90 bg-amber-950/20 p-3 rounded-xl border-l-2 border-amber-500 mb-4 leading-relaxed font-serif">
              {selectedChar.quote}
            </blockquote>

            <p className="text-xs text-stone-300 leading-relaxed">
              {selectedChar.description}
            </p>

            {/* Archetype Skill Bars */}
            <div className="mt-4 space-y-2">
              <div>
                <div className="flex justify-between text-[10px] font-mono text-stone-400 mb-0.5">
                  <span>Astucia / Lectura</span>
                  <span className="text-amber-400">{selectedChar.attributes.astucia}%</span>
                </div>
                <div className="w-full bg-stone-950 rounded-full h-1.5 border border-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${selectedChar.attributes.astucia}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-mono text-stone-400 mb-0.5">
                  <span>Audacia / Retruco</span>
                  <span className="text-amber-400">{selectedChar.attributes.audacia}%</span>
                </div>
                <div className="w-full bg-stone-950 rounded-full h-1.5 border border-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full transition-all duration-500"
                    style={{ width: `${selectedChar.attributes.audacia}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-mono text-stone-400 mb-0.5">
                  <span>Paciencia / Sangre Fría</span>
                  <span className="text-amber-400">{selectedChar.attributes.paciencia}%</span>
                </div>
                <div className="w-full bg-stone-950 rounded-full h-1.5 border border-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${selectedChar.attributes.paciencia}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Confirm Button */}
          <button
            type="button"
            onClick={() => onSelectCharacter?.(selectedChar)}
            className="w-full mt-5 py-2.5 px-4 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-serif font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-amber-900/30 transition-all active:scale-95 flex items-center justify-center gap-2 group"
          >
            <span>Seleccionar a {selectedChar.moniker}</span>
            <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
