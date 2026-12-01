"use client";

import React, { useEffect, useRef, useState } from "react";
import { announce, bindLayer, checkedAttrs, openAttrs } from "@ui-sdk/core";
import { Check, Lock, Users, X } from "lucide-react";
import { useGameStore } from "../../store/game-store";

interface RosterEntry {
  id: string;
  name: string;
  moniker: string;
  subtitle: string;
  color: string;
  available: boolean;
}

const PULPERIA_ROSTER: RosterEntry[] = [
  {
    id: "el_zorro",
    name: "Don Renzo V3",
    moniker: "El Zorro",
    subtitle: "Modelo 3D Pulpería Noir activo",
    color: "#c59b4f",
    available: true
  },
  {
    id: "el_chancho",
    name: "Don Carmelo",
    moniker: "El Chancho",
    subtitle: "Carnicero de pulpería · Modelo 3D activo",
    color: "#9f4a3c",
    available: true
  },
  {
    id: "el_carpincho",
    name: "Don Severo Morales",
    moniker: "El Carpincho",
    subtitle: "Próximamente en la Pulpería",
    color: "#3f4f3c",
    available: false
  },
  {
    id: "el_yaguarete",
    name: "Mateo Luna",
    moniker: "El Yaguareté",
    subtitle: "Próximamente en la Pulpería",
    color: "#7c3f1c",
    available: false
  },
  {
    id: "la_lechuza",
    name: "Doña Clara Varela",
    moniker: "La Lechuza",
    subtitle: "Próximamente en la Pulpería",
    color: "#3b4252",
    available: false
  }
];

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
      {/* Bottom-Right Toggle Tab in GAME_TABLE (never overlaps ScoreBoard) */}
      {!isOpen && currentScreen === "GAME_TABLE" && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="hidden md:flex fixed top-3 left-3 z-20 bg-[#140e0a]/95 backdrop-blur-md border border-[#C8A96A]/45 hover:border-[#C8A96A] px-3 py-2 rounded-xl items-center gap-2 transition active:scale-95 group shadow-lg"
          title="Elenco de la Mesa (Don Renzo y Don Carmelo)"
        >
          <Users className="w-4 h-4 text-[#ff9b54] group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-[#f5e6ca]">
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
                Elenco Pulpería Noir
              </h2>
              <p className="text-[10px] text-[#bfa984]">
                Don Renzo y Don Carmelo disponibles en mesa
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

        {/* Restricted Pulpería Noir Roster (Don Renzo V3 active) */}
        <div
          role="radiogroup"
          aria-label="Personajes de Pulpería"
          className="flex-1 overflow-y-auto p-4 space-y-2.5 pulperia-scroll"
        >
          {PULPERIA_ROSTER.map((char) => {
            const isSelected = char.available && selectedCharId === char.id;

            return (
              <button
                key={char.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={!char.available}
                disabled={!char.available}
                {...checkedAttrs(isSelected)}
                onClick={() => {
                  if (!char.available) return;
                  setSeatCharacter(activeSeat, char.id);
                  announce(`${char.name} asignado al asiento`, {
                    priority: "polite"
                  });
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  !char.available
                    ? "bg-[#120a06]/60 border-[#c59b4f]/15 opacity-60 cursor-not-allowed"
                    : isSelected
                    ? "bg-[#0f3b28]/65 border-[#c59b4f] shadow-[0_0_16px_rgba(197,155,79,0.22)]"
                    : "pulperia-card-inset hover:border-[#c59b4f]/70"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center font-serif font-bold text-sm shadow-inner border border-[#c59b4f]/40 shrink-0"
                    style={{ backgroundColor: char.color, color: "#f3e6cc" }}
                  >
                    {char.name[0]}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-serif font-bold text-[#f3e6cc] truncate">
                        {char.name}
                      </span>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#1a0f0a] border border-[#c59b4f]/35 text-[#e3be74] shrink-0">
                        {char.moniker}
                      </span>
                    </div>
                    <span className="block text-[10px] font-mono text-[#bfa984] mt-0.5">
                      {char.subtitle}
                    </span>
                  </div>
                </div>

                {char.available ? (
                  isSelected ? (
                    <div className="w-6 h-6 rounded-full bg-[#c59b4f] flex items-center justify-center text-[#1a0f0a] shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  ) : (
                    <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full border border-[#c59b4f]/40 text-[#e3be74] shrink-0">
                      Activo
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase px-2 py-0.5 rounded-full border border-[#c59b4f]/20 text-[#bfa984] shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    Próximamente
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
};
