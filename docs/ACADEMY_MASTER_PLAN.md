# Liar's Truco — Interactive Academy Master Plan (`LT-067`)

> **Goal**: Turn Liar's Truco's SEO pages into genuinely interactive, engine-backed learning experiences without delaying the **December 1, 2026** Public Beta.

---

## 1. Phased Delivery

| Phase | Scope | Timing | Status |
| --- | --- | --- | --- |
| **LT-067A (MVP)** | 4 interactive modules embedded in `/valor-de-las-cartas`, `/calcular-envido`, `/reglas-del-truco`, `/senas-del-truco`, backed by `@liars-truco/shared` (`game-core`) and linked to `/demo` & `/jugar`. | Pre-Beta (Nov 2026) | `DONE` |
| **LT-067B (Post-Launch)** | Tactical Puzzles & Bluffing Scenarios ("¿Cantás Falta Envido con 27 siendo mano?", "¿Guardás el 1 de Espadas en primera?"), streak tracking in `localStorage`, Don Renzo voice/dialogue reactions. | Post-Beta (Dec 2026+) | `BACKLOG` |
| **LT-067C (Post-Launch)** | 3D Historical Hand Replays inside the Pulpería Noir canvas with Don Renzo demonstrating classic Argentine Truco plays and video/short embeds. | Post-Beta (Jan 2027+) | `BACKLOG` |

---

## 2. Core Design Principles

1. **Zero Rule Duplication**: Every calculation (`calculateEnvido`, `calculateFaltaEnvidoPoints`, `compareCards`, `getTrucoRank`) comes directly from `@liars-truco/shared` (`packages/game-core`).
2. **Practice-to-Play Funnel**: Every Academy module ends with direct CTAs to `/demo` ("La Mano Perfecta") and `/jugar`.
3. **Privacy & Isolation**: Academy trainers (such as `SenasTrainerWidget`) run strictly client-side in practice mode and never touch 2v2 private Socket.io signal channels.
