"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Card, createCard, Suit } from "@liars-truco/shared";
import {
  ACADEMY_RANKS,
  ACADEMY_SUITS,
  ALL_SPANISH_CARDS,
  explainEnvidoCalculation,
  formatCardName,
  SUIT_LABELS
} from "../../lib/academy-engine";

export const VisualEnvidoLab: React.FC = () => {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "1_espada",
    "7_espada",
    "6_espada"
  ]);
  const [activeSuit, setActiveSuit] = useState<Suit>(Suit.ESPADA);
  const [renzoResult, setRenzoResult] = useState<string | null>(null);

  const selectedCards: Card[] = useMemo(
    () =>
      selectedIds
        .map((id) => ALL_SPANISH_CARDS.find((c) => c.id === id))
        .filter((c): c is Card => Boolean(c)),
    [selectedIds]
  );

  const breakdown = useMemo(
    () => (selectedCards.length === 3 ? explainEnvidoCalculation(selectedCards) : null),
    [selectedCards]
  );

  const toggleCard = (cardId: string) => {
    setRenzoResult(null);
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), cardId];
      }
      return [...prev, cardId];
    });
  };

  const challengeDonRenzo = () => {
    if (!breakdown) return;
    const pool = ALL_SPANISH_CARDS.filter((c) => !selectedIds.includes(c.id));
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    const renzo = explainEnvidoCalculation(shuffled);
    const outcome =
      breakdown.points > renzo.points
        ? "¡Ganaste el Envido!"
        : breakdown.points < renzo.points
          ? "Ganó Don Renzo."
          : "¡Empate! En la mesa gana el que es mano.";
    setRenzoResult(
      `Don Renzo mostró ${shuffled.map(formatCardName).join(", ")} (${renzo.points} pts) vs tus ${breakdown.points} pts → ${outcome}`
    );
  };

  return (
    <section className="seo-card" aria-labelledby="visual-envido-title">
      <h2 id="visual-envido-title">LABORATORIO VISUAL DE ENVIDO (40 CARTAS)</h2>
      <p>Tocá 3 cartas del mazo español para calcular tu tanto con el motor real de Liar&apos;s Truco.</p>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
        {ACADEMY_SUITS.map((suit) => (
          <button
            key={suit}
            type="button"
            onClick={() => setActiveSuit(suit)}
            className="seo-cta"
            style={{
              margin: 0,
              cursor: "pointer",
              opacity: activeSuit === suit ? 1 : 0.65
            }}
          >
            {SUIT_LABELS[suit]}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))", gap: "8px", marginBottom: "16px" }}>
        {ACADEMY_RANKS.map((rank) => {
          const card = createCard(activeSuit, rank);
          const isSelected = selectedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggleCard(card.id)}
              aria-pressed={isSelected}
              style={{
                padding: "10px 6px",
                borderRadius: "10px",
                border: isSelected ? "2px solid #e3be74" : "1px solid rgba(197,155,79,0.35)",
                background: isSelected ? "rgba(15,59,40,0.85)" : "rgba(26,15,10,0.7)",
                color: "#f3e6cc",
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              {rank}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" style={{ padding: "14px", borderRadius: "10px", background: "rgba(15,59,40,0.28)", border: "1px solid rgba(197,155,79,0.45)" }}>
        <p style={{ margin: "0 0 6px" }}>
          <strong>Mano elegida:</strong>{" "}
          {selectedCards.length > 0 ? selectedCards.map(formatCardName).join(" · ") : "Elegí 3 cartas"}
        </p>
        {breakdown ? (
          <>
            <div className="envido-result">{breakdown.points}</div>
            <p style={{ margin: "6px 0 0" }}>{breakdown.formulaText}</p>
            <div style={{ marginTop: "12px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button type="button" onClick={challengeDonRenzo} className="seo-cta" style={{ margin: 0, cursor: "pointer" }}>
                ¿Le ganás a Don Renzo?
              </button>
              <Link href="/demo" className="seo-cta" style={{ margin: 0 }}>
                Jugar con 33 en /demo
              </Link>
            </div>
          </>
        ) : (
          <p style={{ margin: 0 }}>Seleccioná {3 - selectedCards.length} carta(s) más para calcular.</p>
        )}
        {renzoResult && <p style={{ marginTop: "10px", fontWeight: 700 }}>{renzoResult}</p>}
      </div>
    </section>
  );
};
