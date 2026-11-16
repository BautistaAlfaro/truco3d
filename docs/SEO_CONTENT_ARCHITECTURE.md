# SEO & Content Architecture — Liar's Truco

## 1. Public Indexable Routes

| Route | Intent | Interactive Module | Primary CTA |
| --- | --- | --- | --- |
| `/` | Brand / Cinematic Launch Landing | Trailer & Countdown | `/jugar`, `/demo` |
| `/demo` | Instant Playable Onboarding | "La Mano Perfecta" 2v2 3D Demo | `/jugar` |
| `/jugar` | Live 1v1 & 2v2 Online Match | 3D Pulpería Table (`noindex` when `?room=`) | Matchmaking / Invite |
| `/valor-de-las-cartas` | Card Hierarchy Reference | `CardComparatorWidget` + Quiz | `/demo`, `/jugar` |
| `/calcular-envido` | Envido Calculator | `VisualEnvidoLab` + Don Renzo Duel | `/demo`, `/jugar` |
| `/reglas-del-truco` | Argentine Truco Rules | `TrucoCallSimulator` | `/demo`, `/jugar` |
| `/senas-del-truco` | 2v2 Traditional Signals | `SenasTrainerWidget` + Quiz | `/demo`, `/jugar` |

## 2. Technical SEO Signals

- `apps/web/src/app/sitemap.ts`: lists all public indexable routes including `/demo`.
- `apps/web/src/app/robots.ts`: allows indexing of public pages while `/jugar?room=*` sets `robots: { index: false, follow: true }`.
- Every Academy page links internally to `/demo`, `/jugar`, and sibling guides to reinforce topical authority.
