# Interactive Learning Modules — Technical Spec (`LT-067A`)

## 1. Shared Engine Bridge (`apps/web/src/lib/academy-engine.ts`)

Wraps `@liars-truco/shared` (`@liars-truco/game-core`) with zero rule reimplementation:
- `ALL_SPANISH_CARDS`: 40 canonical `Card` objects via `createCard(suit, rank)`.
- `explainEnvidoCalculation(cards)`: uses `calculateEnvido` + produces a human-readable formula string.
- `compareAcademyCards(cardA, cardB)`: uses `compareCards` & `getTrucoRank`.
- `simulateCallPoints(call, nosotrosScore, ellosScore, targetScore)`: uses `calculateFaltaEnvidoPoints` and canonical Truco stakes (`2 / 3 / 4`).

## 2. Client Components (`apps/web/src/components/academy/`)

1. **`CardComparatorWidget.tsx`** (`/valor-de-las-cartas`): 2-slot card duel + "Adiviná quién gana" quiz with streak counter.
2. **`VisualEnvidoLab.tsx`** (`/calcular-envido`): 40-card suit-tabbed picker, formula breakdown, and "¿Le ganás a Don Renzo?" duel.
3. **`TrucoCallSimulator.tsx`** (`/reglas-del-truco`): Interactive Truco/Envido call escalation & Quiero/No Quiero score calculator.
4. **`SenasTrainerWidget.tsx`** (`/senas-del-truco`): Isolated signal explorer and recognition quiz.
