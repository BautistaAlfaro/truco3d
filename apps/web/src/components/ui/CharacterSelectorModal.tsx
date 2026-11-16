"use client";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer, checkedAttrs, openAttrs } from "@ui-sdk/core";
import { Check, Users, X } from "lucide-react";
import {
  CHARACTER_REGISTRY,
  CharacterDefinition
} from "../../config/character-registry";
import { useGameStore } from "../../store/game-store";

export const CharacterSelectorModal: React.FC = () => {
  const isOpen = useGameStore((s) => s.isCharacterModalOpen);
  const setIsOpen = useGameStore((s) => s.setCharacterModalOpen);
  const seatCharacters = useGameStore((s) => s.seatCharacters);
  const setSeatCharacter = useGameStore((s) => s.setSeatCharacter);
  const currentScreen = useGameStore((s) => s.currentScreen);

  const [activeSeat, setActiveSeat] = useState<
    "partner" | "rivalLeft" | "rivalRight"
  >("partner");
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !drawerRef.current) return;
    return bindLayer(drawerRef.current, {
      modal: true,
      onDismiss: () => setIsOpen(false)
    });
  }, [isOpen, setIsOpen]);

  const selectedCharId = seatCharacters[activeSeat];

  return (
    <>
      {/* Floating Toggle Tab on Right Edge in GAME_TABLE (below ScoreBoard) */}
      {!isOpen && currentScreen === "GAME_TABLE" && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed top-60 right-0 z-20 pulperia-panel border-r-0 px-3 py-2.5 rounded-l-2xl flex items-center gap-2 transition active:scale-95 group"
          title="Personalizar Personajes 3D"
        >
          <Users className="w-4 h-4 text-[#c59b4f] group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f3e6cc]">
            Elenco
          </span>
        </button>
      )}

      {/* Drawer on the Right */}
      <aside
        ref={drawerRef}
        aria-label="Selección de Personajes 3D"
        aria-hidden={!isOpen}
        {...openAttrs(isOpen)}
        className={`fixed top-0 right-0 bottom-0 z-50 w-96 max-w-[90vw] pulperia-panel border-y-0 border-r-0 flex flex-col transition-transform duration-300 ease-out select-none ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#c59b4f]/25 bg-[#120a06]/85">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#c59b4f]" />
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#f3e6cc]">
                Elenco de la Mesa
              </h2>
              <p className="text-[10px] text-[#bfa984]">
                Personalización en tiempo real
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar selector de personajes"
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-[#2a1810] rounded-lg text-[#bfa984] hover:text-[#f3e6cc] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seat Tabs */}
        <div className="p-3 border-b border-[#c59b4f]/20 bg-[#120a06]/60">
          <span className="text-[10px] font-mono font-semibold text-[#bfa984] uppercase tracking-wider block mb-1.5">
            Asignar a Asiento
          </span>
          <div
            role="radiogroup"
            aria-label="Asiento a personalizar"
            className="grid grid-cols-3 gap-1.5 pulperia-card-inset p-1 rounded-xl"
          >
            {(
              [
                { id: "partner", label: "Norte / Par" },
                { id: "rivalLeft", label: "Rival Izq" },
                { id: "rivalRight", label: "Rival Der" }
              ] as const
            ).map((tab) => {
              const active = activeSeat === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  {...checkedAttrs(active)}
                  onClick={() => setActiveSeat(tab.id)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                    active
                      ? "bg-[#0f3b28] border border-[#c59b4f] text-[#f3e6cc] font-bold shadow-md"
                      : "text-[#bfa984] hover:text-[#f3e6cc]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Characters List */}
        <div
          role="radiogroup"
          aria-label="Personajes disponibles"
          className="flex-1 overflow-y-auto p-4 space-y-2 pulperia-scroll"
        >
          {CHARACTER_REGISTRY.map((char: CharacterDefinition) => {
            const isSelected = selectedCharId === char.id;

            return (
              <button
                key={char.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                {...checkedAttrs(isSelected)}
                onClick={() => setSeatCharacter(activeSeat, char.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between group ${
                  isSelected
                    ? "bg-[#0f3b28]/60 border-[#c59b4f] shadow-[0_0_16px_rgba(197,155,79,0.22)]"
                    : "pulperia-card-inset hover:border-[#c59b4f]/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-serif font-bold text-xs shadow-inner border border-[#c59b4f]/40"
                    style={{ backgroundColor: char.color, color: "#f3e6cc" }}
                  >
                    {char.name[0]}
                  </div>

                  <div>
                    <span className="block text-xs font-serif font-bold text-[#f3e6cc] group-hover:text-[#e3be74]">
                      {char.name}
                    </span>
                    <span className="text-[10px] font-mono text-[#bfa984]">
                      {char.franchise}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-[#c59b4f] flex items-center justify-center text-[#1a0f0a]">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
};
