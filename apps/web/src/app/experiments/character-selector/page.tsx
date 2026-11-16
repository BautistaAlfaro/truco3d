"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { PulperiaCharacterSelector, PulperiaCharacter } from "../../../components/ui/pulperia/PulperiaCharacterSelector";

export default function CharacterSelectorExperimentPage() {
  const [confirmedCharacter, setConfirmedCharacter] = useState<PulperiaCharacter | null>(null);

  return (
    <main className="min-h-screen bg-stone-950 text-slate-100 flex flex-col justify-between p-4 sm:p-8 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/20 via-stone-950 to-stone-950">
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between pb-6">
        <Link
          href="/"
          className="flex items-center gap-2 px-3.5 py-2 bg-stone-900/80 hover:bg-stone-800 text-stone-300 hover:text-white rounded-xl border border-stone-800 transition text-xs font-mono"
        >
          <ArrowLeft className="w-4 h-4 text-amber-500" />
          <span>Volver al Saloon Principal</span>
        </Link>

        <div className="text-right">
          <span className="text-[11px] font-mono text-amber-400/90 font-bold tracking-widest uppercase block">
            Laboratorio Experimental UI SDK
          </span>
          <span className="text-[10px] text-stone-400">
            Next.js 14 · React 18 · R3F v8 · Sin conflicto de dependencias
          </span>
        </div>
      </div>

      {/* Main Interactive Prototype */}
      <div className="flex-1 flex items-center justify-center my-4">
        <PulperiaCharacterSelector
          onSelectCharacter={(char) => {
            setConfirmedCharacter(char);
          }}
        />
      </div>

      {/* Confirmation Toast Feedback */}
      {confirmedCharacter && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-amber-950/95 border border-amber-500/80 shadow-[0_0_30px_rgba(245,158,11,0.4)] flex items-center gap-3 text-sm font-serif text-amber-100 animate-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <span>
            Personaje seleccionado: <strong>{confirmedCharacter.name}</strong> ({confirmedCharacter.moniker})
          </span>
        </div>
      )}

      {/* Footer */}
      <footer className="max-w-6xl w-full mx-auto text-center pt-6 border-t border-stone-900 text-[11px] font-mono text-stone-500">
        Liar&apos;s Truco · Prototipo Aislado de Arquitectura de Interfaces · Estilo Pulpería Noir
      </footer>
    </main>
  );
}
