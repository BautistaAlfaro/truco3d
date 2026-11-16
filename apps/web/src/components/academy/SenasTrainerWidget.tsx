"use client";

import React, { useState } from "react";
import Link from "next/link";

interface SignalItem {
  readonly id: string;
  readonly card: string;
  readonly gesture: string;
  readonly tip: string;
}

const ACADEMY_SIGNALS: readonly SignalItem[] = [
  { id: "eyebrows", card: "Ancho de Espadas (1♠)", gesture: "Levantar las cejas", tip: "La carta más alta del Truco: avisale a tu compañero para que te guarde la vuelta." },
  { id: "wink", card: "Ancho de Bastos (1♣)", gesture: "Guiñar un ojo", tip: "Segunda carta más fuerte; ideal para presionar con Retruco." },
  { id: "mouth_right", card: "7 de Espadas", gesture: "Torcer la boca a un costado", tip: "Tercera carta del mazo; muy fuerte para definir primera o segunda baza." },
  { id: "mouth_left", card: "7 de Oros", gesture: "Torcer la boca al otro costado", tip: "Cuarta carta del mazo; clave para respaldar al compañero." },
  { id: "kiss", card: "Todos los 2", gesture: "Dar un beso al aire", tip: "Bueno para ganar primera o sostener una parda." }
];

export const SenasTrainerWidget: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const current = ACADEMY_SIGNALS[selectedIdx];
  const quizTarget = ACADEMY_SIGNALS[quizIdx];

  const handleAnswer = (guessId: string) => {
    if (guessId === quizTarget.id) {
      setQuizFeedback(`¡Exacto! "${quizTarget.gesture}" significa ${quizTarget.card}.`);
    } else {
      setQuizFeedback(`No era esa: "${quizTarget.gesture}" corresponde a ${quizTarget.card}.`);
    }
  };

  const nextQuestion = () => {
    setQuizIdx((prev) => (prev + 1) % ACADEMY_SIGNALS.length);
    setQuizFeedback(null);
  };

  return (
    <section className="seo-card" aria-labelledby="senas-trainer-title">
      <h2 id="senas-trainer-title">ENTRENADOR INTERACTIVO DE SEÑAS (MODO PRÁCTICA)</h2>
      <p>Explorá cada gesto tradicional y entrená tu lectura antes de jugar 2v2 online.</p>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
        {ACADEMY_SIGNALS.map((sig, i) => (
          <button
            key={sig.id}
            type="button"
            onClick={() => setSelectedIdx(i)}
            className="seo-cta"
            style={{ margin: 0, cursor: "pointer", opacity: selectedIdx === i ? 1 : 0.65 }}
          >
            {sig.card}
          </button>
        ))}
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(15,59,40,0.28)", border: "1px solid rgba(197,155,79,0.45)", marginBottom: "16px" }}>
        <strong>{current.card} → {current.gesture}</strong>
        <p style={{ margin: "6px 0 0" }}>{current.tip}</p>
      </div>

      <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(26,15,10,0.65)", border: "1px solid rgba(197,155,79,0.3)" }}>
        <strong>Desafío rápido:</strong> Tu compañero hace el gesto <em>&ldquo;{quizTarget.gesture}&rdquo;</em>. ¿Qué carta tiene?
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
          {ACADEMY_SIGNALS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleAnswer(opt.id)}
              className="seo-cta"
              style={{ margin: 0, cursor: "pointer" }}
            >
              {opt.card}
            </button>
          ))}
        </div>
        {quizFeedback && (
          <div aria-live="polite" style={{ marginTop: "10px" }}>
            <p style={{ margin: 0 }}>{quizFeedback}</p>
            <button type="button" onClick={nextQuestion} className="seo-cta" style={{ margin: "8px 0 0", cursor: "pointer" }}>
              Otra seña
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "16px" }}>
        <Link href="/demo" className="seo-cta" style={{ margin: 0 }}>Probar mesa 2v2 en /demo</Link>
        <Link href="/jugar" className="seo-cta" style={{ margin: 0 }}>Jugar 2v2 con Señas Privadas</Link>
      </div>
    </section>
  );
};
