# Argentine Truco Canonical Rules Reference (`packages/game-core`)

> Authoritative reference matching `packages/game-core/src/truco-rank.ts`, `envido.ts`, and `round-resolver.ts`.

---

## 1. 40-Card Spanish Deck & Truco Hierarchy (Highest to Lowest)

1. `1 de Espadas` (Ancho de Espadas) — Rank 14
2. `1 de Bastos` (Ancho de Bastos) — Rank 13
3. `7 de Espadas` — Rank 12
4. `7 de Oros` — Rank 11
5. All `3`s (`3` of any suit) — Rank 10
6. All `2`s (`2` of any suit) — Rank 9
7. `1 de Oros` & `1 de Copas` (Anchos falsos) — Rank 8
8. All `12`s (Reyes) — Rank 7
9. All `11`s (Caballos) — Rank 6
10. All `10`s (Sotas) — Rank 5
11. `7 de Copas` & `7 de Bastos` (Sietes falsos) — Rank 4
12. All `6`s — Rank 3
13. All `5`s — Rank 2
14. All `4`s — Rank 1

---

## 2. Envido Calculation

- Figures (`10`, `11`, `12`) have Envido value `0`; cards `1`–`7` keep their face value.
- **2 cards of the same suit**: `val1 + val2 + 20`.
- **3 cards of the same suit**: sum of the two highest values + `20` (max `33` with `7 + 6 + 20`).
- **3 different suits**: highest single Envido value (`0`–`7`).
- **Falta Envido**: `Math.max(1, targetScore - Math.max(scoreTeamA, scoreTeamB))`.

---

## 3. Pardas (Tied Tricks)

- **1ª Baza parda**: Whoever wins 2ª Baza wins the hand (if 2ª is also parda, 3ª decides; if all 3 parda, *mano* wins).
- **2ª or 3ª Baza parda**: Winner of 1ª Baza wins the hand.
