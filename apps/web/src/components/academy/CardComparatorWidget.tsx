"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@liars-truco/shared";
import {
  ALL_SPANISH_CARDS,
  compareAcademyCards,
  formatCardName
} from "../../lib/academy-engine";

export const CardComparatorWidget: React.FC = () => {
  const [cardAId, setCardAId] = useState("1_espada");
  const [cardBId, setCardBId] = useState("7_espada");
  const [quizMode, setQuizMode] = useState(false);
  const [quizPair, setQuizPair] = useState<[Card, Card]>(() => [
    ALL_SPANISH_CARDS[0],
    ALL_SPANISH_CARDS[16]
  ]);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  const cardA = useMemo(
    () => ALL_SPANISH_CARDS.find((c) => c.id === cardAId) ?? ALL_SPANISH_CARDS[0],
    [cardAId]
  );
  const cardB = useMemo(
    () => ALL_SPANISH_CARDS.find((c) => c.id === cardBId) ?? ALL_SPANISH_CARDS[1],
    [cardBId]
  );

  const comparison = useMemo(() => compareAcademyCards(cardA, cardB), [cardA, cardB]);

  const nextQuiz = () => {
    const idxA = Math.floor(Math.random() * ALL_SPANISH_CARDS.length);
    let idxB = Math.floor(Math.random() * ALL_SPANISH_CARDS.length);
    if (idxB === idxA) idxB = (idxA + 1) % ALL_SPANISH_CARDS.length;
    setQuizPair([ALL_SPANISH_CARDS[idxA], ALL_SPANISH_CARDS[idxB]]);
    setQuizFeedback(null);
  };

  const answerQuiz = (guess: "A" | "B" | "TIE") => {
    const res = compareAcademyCards(quizPair[0], quizPair[1]);
    if (res.winner === guess) {
      setStreak((s) => s + 1);
      setQuizFeedback(`¡Correcto! ${res.explanation}`);
    } else {
      setStreak(0);
      setQuizFeedback(`Casi: ${res.explanation}`);
    }
  };

  return (
    <section className="seo-card" aria-labelledby="comparator-title">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <h2 id="comparator-title" style={{ margin: 0 }}>COMPARADOR INTERACTIVO DE CARTAS</h2>
        <button
          type="button"
          onClick={() => {
            setQuizMode((v) => !v);
            setQuizFeedback(null);
          }}
          className="seo-cta"
          style={{ margin: 0, cursor: "pointer" }}
        >
          {quizMode ? "Volver al Comparador" : "Modo Desafío: Adiviná quién gana"}
        </button>
      </div>

      {!quizMode ? (
        <>
          <p>Elegí dos cartas españolas para comparar su jerarquía real del motor de Liar&apos;s Truco.</p>
          <div className="envido-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            <div className="envido-card">
              <label htmlFor="cmp-card-a">Tu Carta</label>
              <select id="cmp-card-a" value={cardAId} onChange={(e) => setCardAId(e.target.value)}>
                {ALL_SPANISH_CARDS.map((c) => (
                  <option key={c.id} value={c.id}>{formatCardName(c)}</option>
                ))}
              </select>
            </div>
            <div className="envido-card">
              <label htmlFor="cmp-card-b">Carta Rival</label>
              <select id="cmp-card-b" value={cardBId} onChange={(e) => setCardBId(e.target.value)}>
                {ALL_SPANISH_CARDS.map((c) => (
                  <option key={c.id} value={c.id}>{formatCardName(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div aria-live="polite" style={{ marginTop: "16px", padding: "14px", borderRadius: "10px", background: "rgba(15,59,40,0.28)", border: "1px solid rgba(197,155,79,0.45)" }}>
            <strong>
              {comparison.winner === "A"
                ? `Gana Tu Carta (${formatCardName(cardA)})`
                : comparison.winner === "B"
                  ? `Gana Carta Rival (${formatCardName(cardB)})`
                  : "Empate (Parda)"}
            </strong>
            <p style={{ margin: "6px 0 0" }}>{comparison.explanation}</p>
          </div>
        </>
      ) : (
        <div style={{ marginTop: "14px" }}>
          <p><strong>Racha actual: {streak}</strong> — ¿Qué carta gana la baza?</p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", margin: "12px 0" }}>
            <button type="button" onClick={() => answerQuiz("A")} className="seo-cta" style={{ margin: 0, cursor: "pointer" }}>
              Gana {formatCardName(quizPair[0])}
            </button>
            <button type="button" onClick={() => answerQuiz("TIE")} className="seo-cta" style={{ margin: 0, cursor: "pointer" }}>
              Parda (Empate)
            </button>
            <button type="button" onClick={() => answerQuiz("B")} className="seo-cta" style={{ margin: 0, cursor: "pointer" }}>
              Gana {formatCardName(quizPair[1])}
            </button>
          </div>
          {quizFeedback && (
            <div aria-live="polite" style={{ marginTop: "10px" }}>
              <p>{quizFeedback}</p>
              <button type="button" onClick={nextQuiz} className="seo-cta" style={{ margin: "6px 0 0", cursor: "pointer" }}>
                Siguiente Mano
              </button>
            </div>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "18px" }}>
        <Link href="/demo" className="seo-cta" style={{ margin: 0 }}>Probalo en La Mano Perfecta (Demo 3D)</Link>
        <Link href="/jugar" className="seo-cta" style={{ margin: 0 }}>Jugar Partida Online</Link>
      </div>
    </section>
  );
};
