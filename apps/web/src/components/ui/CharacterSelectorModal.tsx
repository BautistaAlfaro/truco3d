"use client";

import React, { useState } from "react";
import { Users, X, Check } from "lucide-react";
import { CHARACTER_REGISTRY, CharacterDefinition } from "../../config/character-registry";
import { useGameStore } from "../../store/game-store";

export const CharacterSelectorModal: React.FC = () => {
  const isOpen = useGameStore((s) => s.isCharacterModalOpen);
  const setIsOpen = useGameStore((s) => s.setCharacterModalOpen);
  const seatCharacters = useGameStore((s) => s.seatCharacters);
  const setSeatCharacter = useGameStore((s) => s.setSeatCharacter);

  const [activeSeat, setActiveSeat] = useState<"partner" | "rivalLeft" | "rivalRight">("partner");

  const selectedCharId = seatCharacters[activeSeat];

  return (
    <>
      {/* Floating Toggle Tab on Right Screen Border */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed top-24 right-0 z-30 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-l border-t border-b border-slate-700/80 px-3 py-2.5 rounded-l-xl shadow-2xl flex items-center gap-2 transition active:scale-95 group"
          title="Personalizar Personajes 3D"
        >
          <Users className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
            Personajes
          </span>
        </button>
      )}

      {/* Drawer on the Right (Max width 360px) */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-40 w-96 max-w-[90vw] bg-slate-950/95 backdrop-blur-2xl border-l border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-out select-none ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-100">
                Selección de Personajes
              </h2>
              <p className="text-[10px] text-slate-400">20 personajes legendarios en tiempo real</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seat Tabs */}
        <div className="p-3 border-b border-slate-800/80 bg-slate-900/40">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
            Asignar a Asiento:
          </span>
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveSeat("partner")}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                activeSeat === "partner"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Compañero
            </button>
            <button
              type="button"
              onClick={() => setActiveSeat("rivalLeft")}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                activeSeat === "rivalLeft"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Rival Izq
            </button>
            <button
              type="button"
              onClick={() => setActiveSeat("rivalRight")}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                activeSeat === "rivalRight"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Rival Der
            </button>
          </div>
        </div>

        {/* 20 Characters Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {CHARACTER_REGISTRY.map((char: CharacterDefinition) => {
            const isSelected = selectedCharId === char.id;

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => setSeatCharacter(activeSeat, char.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between group ${
                  isSelected
                    ? "bg-amber-950/40 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                    : "bg-slate-900/60 hover:bg-slate-800/80 border-slate-800/80 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Color Orb / Avatar Badge */}
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-inner"
                    style={{ backgroundColor: char.color, color: "#ffffff" }}
                  >
                    {char.name[0]}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-100 group-hover:text-white">
                        {char.name}
                      </span>

                    </div>
                    <span className="text-[10px] text-slate-400">{char.franchise}</span>
                  </div>
                </div>

                {/* Selected Checkmark */}
                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-slate-950">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
