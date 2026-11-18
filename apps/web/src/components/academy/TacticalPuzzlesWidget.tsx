"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatCardName } from "../../lib/academy-engine";
import { TACTICAL_PUZZLES } from "../../lib/academy-puzzles";

const STORAGE_KEY = "liars_truco_academy_puzzles_v1";

export const TacticalPuzzlesWidget: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const puzzle = TACTICAL_PUZZLES[index];
  const chosen = puzzle.options.find((o) => o.id === selectedOptionId) ?? null;

  const choose = (optId: string, isBest: boolean) => {
    setSelectedOptionId(optId);
    if (isBest && !solvedIds.includes(puzzle.id)) {
      const next = [...solvedIds, puzzle.id];
      setSolvedIds(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const nextPuzzle = () => {
    setSelectedOptionId(null);
    setIndex((i) => (i + 1) % TACTICAL_PUZZLES.length);
  };

  return (
    <section className="seo-card" aria-labelledby="tactical-puzzles-title">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <h2 id="tactical-puzzles-title" style={{ margin: 0 }}>
          DESAFÍOS TÁCTICOS CON DON RENZO
        </h2>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#ff9b54" }}>
          Resueltos: {solvedIds.length}/{TACTICAL_PUZZLES.length}
        </span>
      </div>

      <p style={{ marginTop: "10px" }}>
        <strong>Escenario {index + 1}: {puzzle.title}</strong> — {puzzle.situation}
      </p>

      <p style={{ fontSize: "13px", color: "#e4c194" }}>
        <strong>Tus cartas:</strong> {puzzle.hand.map(formatCardName).join(" · ")}
      </p>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
        {puzzle.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => choose(opt.id, opt.isBest)}
            className="seo-cta"
            style={{
              margin: 0,
              cursor: "pointer",
              opacity: selectedOptionId && selectedOptionId !== opt.id ? 0.65 : 1
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {chosen && (
        <div
          aria-live="polite"
          style={{
            marginTop: "14px",
            padding: "14px",
            borderRadius: "10px",
            background: chosen.isBest ? "rgba(15,59,40,0.45)" : "rgba(143,37,50,0.3)",
            border: "1px solid rgba(197,155,79,0.5)"
          }}
        >
          <p style={{ margin: 0 }}>{chosen.feedback}</p>
          <p style={{ margin: "8px 0 0", fontSize: "12px", fontStyle: "italic", color: "#dec69f" }}>
            Don Renzo: &ldquo;{puzzle.donRenzoTip}&rdquo;
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
            <button type="button" onClick={nextPuzzle} className="seo-cta" style={{ margin: 0, cursor: "pointer" }}>
              Siguiente Desafío
            </button>
            <Link href="/jugar" className="seo-cta" style={{ margin: 0 }}>
              Aplicarlo en la Mesa 3D
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};
