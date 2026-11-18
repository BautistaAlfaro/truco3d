"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Film, Play, RotateCcw } from "lucide-react";

interface ReplayStep {
  readonly actor: string;
  readonly action: string;
  readonly scoreA: number;
  readonly scoreB: number;
  readonly commentary: string;
}

interface HistoricalReplay {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly handSummary: string;
  readonly steps: readonly ReplayStep[];
}

const REPLAYS: readonly HistoricalReplay[] = [
  {
    id: "33_mano",
    title: "El 33 de Mano con Falta Envido",
    subtitle: "Clásico de pulpería · Mano 14 vs 12",
    handSummary: "Vos: 7 de Espada, 6 de Espada, 1 de Espada (33 Envido)",
    steps: [
      {
        actor: "Reparto",
        action: "Recibís 33 de Envido y el Ancho de Espadas siendo mano.",
        scoreA: 14,
        scoreB: 12,
        commentary: "Don Renzo: 'Con 33 de mano y el macho, no hay apuro. Esperá que el rival se confíe.'"
      },
      {
        actor: "Vos",
        action: "Cantás ENVIDO para tantear.",
        scoreA: 14,
        scoreB: 12,
        commentary: "Si te dicen No Quiero sumás 1 punto y ganás igual; si reviran, los llevás a la Falta."
      },
      {
        actor: "Don Renzo",
        action: "Revira con FALTA ENVIDO (cree tener 31 de Basto).",
        scoreA: 14,
        scoreB: 12,
        commentary: "Cayó en la trampa: su 31 de Basto es fuerte, pero 33 de mano es imbatible."
      },
      {
        actor: "Resolución",
        action: "¡QUIERO! Cantás '33 son mejores' y cerrás la partida.",
        scoreA: 15,
        scoreB: 12,
        commentary: "Victoria limpia por Envido sin siquiera mostrar el 1 de Espada."
      }
    ]
  },
  {
    id: "mentira_4_copas",
    title: "La Mentira del 4 de Copas",
    subtitle: "Psicología Liar's Bar · Mano 28 vs 28",
    handSummary: "Vos: 4 de Copas, 5 de Basto, 6 de Oro (basura pura)",
    steps: [
      {
        actor: "Rival",
        action: "Tira un 10 de Oros en primera y duda antes de jugar.",
        scoreA: 28,
        scoreB: 28,
        commentary: "Don Renzo: 'Fijate el tiempo que tardó: cuando tiran una figura en primera, casi siempre esconden poco atrás.'"
      },
      {
        actor: "Vos",
        action: "Tirás el 4 de Copas y cantás ¡TRUCO! con rostro de piedra.",
        scoreA: 28,
        scoreB: 28,
        commentary: "El rival interpreta el Truco con 4 en mesa como señal de ancho o 3 escondido."
      },
      {
        actor: "Rival",
        action: "Se va al mazo ('No quiero').",
        scoreA: 29,
        scoreB: 28,
        commentary: "Ganaste 1 punto clave con la peor carta del mazo leyendo la debilidad ajena."
      }
    ]
  },
  {
    id: "parda_primera",
    title: "Parda en Primera, Define la Segunda",
    subtitle: "Regla oficial de pardas · Mano 10 vs 11",
    handSummary: "Vos: 3 de Basto, 2 de Oro, 7 de Copa",
    steps: [
      {
        actor: "Primera Baza",
        action: "Ambos juegan un 3 (3 de Basto vs 3 de Espada): ¡PARDA!",
        scoreA: 10,
        scoreB: 11,
        commentary: "Al empatar la primera baza, quien gane la segunda se lleva automáticamente la mano."
      },
      {
        actor: "Segunda Baza",
        action: "Jugás 2 de Oro y superás al 12 de Copas del rival.",
        scoreA: 12,
        scoreB: 11,
        commentary: "No hace falta jugar la tercera: la parda en primera convierte la segunda en decisiva."
      }
    ]
  }
];

export const ReplaysClient: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);

  const replay = REPLAYS[selectedIdx]!;
  const step = replay.steps[stepIdx]!;

  const selectReplay = (idx: number) => {
    setSelectedIdx(idx);
    setStepIdx(0);
  };

  return (
    <div className="min-h-screen bg-[#0c0705] text-[#f3e6cc] px-4 py-8 md:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c59b4f]/25 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/reglas-del-truco"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a0f0a] border border-[#c59b4f]/35 hover:border-[#c59b4f] text-xs font-mono text-[#bfa984] hover:text-[#f3e6cc] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Academia
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-serif font-black tracking-wide text-[#f3e6cc] flex items-center gap-2">
                <Film className="w-6 h-6 text-[#c59b4f]" />
                Replays Históricos de Pulpería
              </h1>
              <p className="text-xs font-mono text-[#bfa984]">
                Estudiá manos icónicas paso a paso con análisis táctico de Don Renzo
              </p>
            </div>
          </div>

          <Link
            href="/jugar"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] text-[#fff8ea] text-xs font-serif font-black uppercase tracking-wider"
          >
            <Play className="w-3.5 h-3.5" />
            Probar en Mesa 3D
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {REPLAYS.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => selectReplay(i)}
              className={`text-left p-4 rounded-2xl border transition ${
                i === selectedIdx
                  ? "bg-[#1e120b] border-[#c59b4f] shadow-lg"
                  : "bg-[#140b07] border-[#c59b4f]/20 hover:border-[#c59b4f]/50"
              }`}
            >
              <div className="text-sm font-serif font-bold text-[#f3e6cc]">{r.title}</div>
              <div className="text-[11px] font-mono text-[#bfa984] mt-1">{r.subtitle}</div>
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/35 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c59b4f]/20 pb-3">
            <div>
              <h2 className="text-lg font-serif font-bold text-[#f3e6cc]">{replay.title}</h2>
              <p className="text-xs font-mono text-[#e3be74]">{replay.handSummary}</p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#0d0705] border border-[#c59b4f]/25 font-mono text-xs">
              Nosotros <span className="text-emerald-400 font-bold">{step.scoreA}</span> —{" "}
              <span className="text-amber-300 font-bold">{step.scoreB}</span> Ellos
            </div>
          </div>

          <div className="rounded-xl bg-[#0e0805] border border-[#c59b4f]/25 p-5 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[#c59b4f]">
              <span>Turno: {step.actor}</span>
              <span>
                Paso {stepIdx + 1} / {replay.steps.length}
              </span>
            </div>
            <p className="text-base font-serif font-bold text-[#f3e6cc]">{step.action}</p>
            <p className="text-xs text-[#d6c29e] italic border-l-2 border-[#c59b4f] pl-3">
              {step.commentary}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1a0f0a] border border-[#c59b4f]/30 text-xs font-mono text-[#f3e6cc] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </button>

            <button
              type="button"
              onClick={() => setStepIdx(0)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#120b07] border border-[#c59b4f]/20 text-xs font-mono text-[#bfa984] hover:text-[#f3e6cc]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar
            </button>

            <button
              type="button"
              disabled={stepIdx >= replay.steps.length - 1}
              onClick={() => setStepIdx((s) => Math.min(replay.steps.length - 1, s + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#c59b4f] text-[#1a0f0a] text-xs font-black uppercase tracking-wider disabled:opacity-40"
            >
              Siguiente
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
