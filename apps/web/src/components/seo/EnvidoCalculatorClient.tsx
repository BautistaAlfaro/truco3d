"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { calculateHandEnvido, SimpleCard, SpanishSuit } from "../../lib/envido-calc";

const SUITS: { id: SpanishSuit; label: string }[] = [
  { id: "ESPADA", label: "Espada" },
  { id: "BASTO", label: "Basto" },
  { id: "ORO", label: "Oro" },
  { id: "COPA", label: "Copa" }
];

const VALUES: SimpleCard["value"][] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

export const EnvidoCalculatorClient: React.FC = () => {
  const [hand, setHand] = useState<SimpleCard[]>([
    { value: 7, suit: "ESPADA" },
    { value: 6, suit: "ESPADA" },
    { value: 12, suit: "ORO" }
  ]);
  const [selectedSuit, setSelectedSuit] = useState<SpanishSuit>("BASTO");

  const toggleCard = (card: SimpleCard) => {
    const exists = hand.some((c) => c.value === card.value && c.suit === card.suit);
    if (exists) {
      setHand(hand.filter((c) => !(c.value === card.value && c.suit === card.suit)));
      return;
    }
    if (hand.length >= 3) {
      setHand([...hand.slice(1), card]);
    } else {
      setHand([...hand, card]);
    }
  };

  const breakdown = calculateHandEnvido(hand);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#c59b4f]/40 bg-[#1a0f0a] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#c59b4f]">
              Tu Puntaje Calculado
            </span>
            <div
              data-testid="envido-score-result"
              className="text-4xl font-serif font-black text-[#f3e6cc] mt-1"
            >
              {breakdown.score} puntos
            </div>
            <p className="text-sm text-[#bfa984] mt-2">{breakdown.explanation}</p>
          </div>
          <button
            type="button"
            onClick={() => setHand([])}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#c59b4f]/35 text-xs font-mono text-[#bfa984] hover:text-[#f3e6cc] hover:border-[#c59b4f]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar Mano</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[0, 1, 2].map((slotIdx) => {
            const card = hand[slotIdx];
            return (
              <div
                key={slotIdx}
                className="px-4 py-2.5 rounded-xl border border-[#c59b4f]/30 bg-[#120a07] min-w-[130px]"
              >
                <span className="block text-[10px] font-mono text-[#bfa984]">Carta {slotIdx + 1}</span>
                <span className="text-sm font-serif font-bold text-[#f3e6cc]">
                  {card ? `${card.value} de ${card.suit}` : "Sin elegir"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#c59b4f]/25 bg-[#1a0f0a] p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {SUITS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSuit(s.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                selectedSuit === s.id
                  ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc]"
                  : "bg-[#120a07] border-[#c59b4f]/25 text-[#bfa984] hover:text-[#f3e6cc]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {VALUES.map((v) => {
            const active = hand.some((c) => c.value === v && c.suit === selectedSuit);
            return (
              <button
                key={`${selectedSuit}-${v}`}
                type="button"
                onClick={() => toggleCard({ value: v, suit: selectedSuit })}
                className={`py-2.5 rounded-xl font-serif font-bold text-sm border transition ${
                  active
                    ? "bg-[#c59b4f] text-[#1a0f0a] border-[#f3e6cc]"
                    : "bg-[#120a07] text-[#f3e6cc] border-[#c59b4f]/25 hover:border-[#c59b4f]"
                }`}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
