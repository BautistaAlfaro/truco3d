"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { simulateCallPoints, TrucoCallOption } from "../../lib/academy-engine";

const CALL_OPTIONS: readonly { id: TrucoCallOption; label: string }[] = [
  { id: "TRUCO", label: "Truco" },
  { id: "RETRUCO", label: "Retruco" },
  { id: "VALE_CUATRO", label: "Vale Cuatro" },
  { id: "ENVIDO", label: "Envido" },
  { id: "REAL_ENVIDO", label: "Real Envido" },
  { id: "FALTA_ENVIDO", label: "Falta Envido" }
];

export const TrucoCallSimulator: React.FC = () => {
  const [selectedCall, setSelectedCall] = useState<TrucoCallOption>("TRUCO");
  const [nosotrosScore, setNosotrosScore] = useState(11);
  const [ellosScore, setEllosScore] = useState(12);
  const [targetScore, setTargetScore] = useState<15 | 30>(15);
  const [response, setResponse] = useState<"QUIERO" | "NO_QUIERO">("QUIERO");

  const sim = useMemo(
    () => simulateCallPoints(selectedCall, nosotrosScore, ellosScore, targetScore),
    [selectedCall, nosotrosScore, ellosScore, targetScore]
  );

  const awarded = response === "QUIERO" ? sim.acceptedPoints : sim.declinedPoints;

  return (
    <section className="seo-card" aria-labelledby="truco-sim-title">
      <h2 id="truco-sim-title">SIMULADOR INTERACTIVO DE CANTOS</h2>
      <p>Probá cómo escalan los puntos en Truco y Envido antes de sentarte en la pulpería.</p>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
        {CALL_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setSelectedCall(opt.id)}
            className="seo-cta"
            style={{
              margin: 0,
              cursor: "pointer",
              opacity: selectedCall === opt.id ? 1 : 0.65
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="envido-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        <div className="envido-card">
          <label htmlFor="sim-nosotros">Nosotros</label>
          <input
            id="sim-nosotros"
            type="number"
            min={0}
            max={targetScore - 1}
            value={nosotrosScore}
            onChange={(e) => setNosotrosScore(Math.max(0, Math.min(targetScore - 1, Number(e.target.value) || 0)))}
          />
        </div>
        <div className="envido-card">
          <label htmlFor="sim-ellos">Ellos</label>
          <input
            id="sim-ellos"
            type="number"
            min={0}
            max={targetScore - 1}
            value={ellosScore}
            onChange={(e) => setEllosScore(Math.max(0, Math.min(targetScore - 1, Number(e.target.value) || 0)))}
          />
        </div>
        <div className="envido-card">
          <label htmlFor="sim-target">Partida a</label>
          <select
            id="sim-target"
            value={targetScore}
            onChange={(e) => setTargetScore(Number(e.target.value) === 30 ? 30 : 15)}
          >
            <option value={15}>15 puntos</option>
            <option value={30}>30 puntos</option>
          </select>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
        <button
          type="button"
          onClick={() => setResponse("QUIERO")}
          className="seo-cta"
          style={{ margin: 0, cursor: "pointer", opacity: response === "QUIERO" ? 1 : 0.65 }}
        >
          Rival dice: Quiero
        </button>
        <button
          type="button"
          onClick={() => setResponse("NO_QUIERO")}
          className="seo-cta"
          style={{ margin: 0, cursor: "pointer", opacity: response === "NO_QUIERO" ? 1 : 0.65 }}
        >
          Rival dice: No Quiero
        </button>
      </div>

      <div aria-live="polite" style={{ marginTop: "14px", padding: "14px", borderRadius: "10px", background: "rgba(15,59,40,0.28)", border: "1px solid rgba(197,155,79,0.45)" }}>
        <strong>En juego: {awarded} punto(s)</strong>
        <p style={{ margin: "6px 0 0" }}>{sim.summary}</p>
      </div>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "16px" }}>
        <Link href="/demo" className="seo-cta" style={{ margin: 0 }}>Practicar en La Mano Perfecta (/demo)</Link>
        <Link href="/jugar" className="seo-cta" style={{ margin: 0 }}>Jugar Partida Real</Link>
      </div>
    </section>
  );
};
