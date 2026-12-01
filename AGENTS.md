# LIAR'S TRUCO — Agent Operating Rules (Antigravity Native)

> Scope: Existing monorepo (`BautistaAlfaro/truco3d`). Never reinvent the application or migrate the stack without explicit approval. These rules apply to every agent operating in this repository.

## 0. Product Objective
Build and polish **LIAR'S TRUCO**: a multiplayer 3D web game combining traditional Argentine Truco with *Liar's Bar*-style psychological tension, set inside a cinematic 3D Argentine bar (pulpería). It must feel like a polished video game, never an administrative dashboard with a 3D canvas.

## 1. Source of Truth & Revalidation
Before making decisions, inspect `docs/MASTER_PLAN.md`, `docs/BACKLOG.md`, `README.md`, `CHECKPOINT.md`, `package.json`, `pnpm-workspace.yaml`, workspace `package.json` files, `git status`, and the real source code.
- `CHECKPOINT.md` and `README.md` are historical context — NEVER treat them as proof that current features compile or render.
- Never invent completed features. Flag any divergence between docs and real implementation.

## 2. Monorepo Boundaries (Do Not Violate)
- `packages/game-core`: Pure deterministic Truco engine, card ranking, Envido, round resolution, and state sanitization. Must NOT import DOM, React, Socket.io, or server modules. Keep RNG and clock injectable for deterministic tests.
- `packages/shared`: Shared DTOs, Zod schemas, and Socket.io contracts. Changes to network messages require sequential coordination (`shared` -> `apps/server` -> `apps/web`) and compatibility tests.
- `apps/server`: Express + Socket.io authoritative server (`RoomManager`, `GameRoom`, `SocketGateway`). Serialized command queue, `actionId` idempotency, ACKs, `sessionToken` reconnection, and per-player/per-team privacy.
- `apps/web`: Next.js 14 App Router + React 18 + Three.js + React Three Fiber + Drei + Postprocessing + Zustand + `presentationBus`. Rendering, input, 3D scene, HUD, audio, and presentation only. NEVER compute official game outcomes on the client.
- Root quality scripts: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`.

## 3. Gameplay & Security Invariants
- Preserve canonical Argentine Truco hierarchy (1 Espada > 1 Basto > 7 Espada > 7 Oro > 3 > 2 > 1 Falsos > 12 > 11 > 10 > 7 Falsos > 6 > 5 > 4), canonical pardas rules, and Envido scoring.
- Hidden hands and deck cards MUST NEVER be leaked to opponents. `buildPlayerView` sanitization is a strict security boundary.
- In 2v2 mode, private signals (`señas`) MUST reach ONLY the authorized teammate socket — never opponents or spectators.
- Every Socket.io command mutating game state must pass Zod validation, room membership checks, turn/phase validation, and command serialization.
- Preserve command idempotency (`actionId`) and `sessionToken` reconnection without losing hand or seat state.
- Client animations must never block or override authoritative server confirmations.

## 4. Antigravity Multi-Agent Workflow
- **Orchestrator (`coordinator`)**: Reads `docs/MASTER_PLAN.md` and `docs/BACKLOG.md`, selects approved `READY` tasks, checks dependencies, delegates to specialists via `/swarm` or bounded subagents, enforces verification, and updates `docs/BACKLOG.md`.
- **On-Demand Activation**: Do NOT keep 7 idle agent conversations open permanently. Spawn or activate only the roles needed for the current task.
- **Worktree Isolation**: Never run two writers simultaneously on the same checkout. Use `/swarm` with `workspace: "share"` for concurrent writers, assigning explicit file ownership per ticket.
- **Sequential `packages/shared` Rule**: When a task touches `packages/shared`, update contract -> server -> web sequentially, never in parallel.
- **No Unapproved Remote Git Operations**: Never execute `git push`, `merge` to `main`, or `deploy` without explicit human approval.

## 5. Quality Gates & Visual QA
- Never mark a task `DONE` solely because `tsc` passes.
- Required gates before closing code tasks:
  1. `pnpm test`
  2. `pnpm -r run typecheck`
  3. `pnpm build` (for UI/build-impacting changes)
  4. Native `/browser` subagent inspection on `http://localhost:3000` with real screenshots and zero console/network errors for any `apps/web` visual/UI task.
  5. Independent `reviewer` diff audit (read-only).
- Never disable or weaken tests to make them pass, and never silence TypeScript errors with unjustified `any` or `@ts-ignore`.
- Never read or print `.env`, tokens, credentials, or private keys.

## 6. 3D Performance & Presentation Discipline
- Keep presentation (`presentationBus`, `PresentationDirector`, `CameraController`, `LightingController`) decoupled from authoritative game state.
- Avoid per-frame allocations (`new THREE.Vector3()`, textures, geometries, materials inside `useFrame`) and clean up listeners/timers/effects.
- Maintain shadow discipline and monitor FPS impact when adding meshes, lights, or postprocessing.
- Always load workspace skills from `.agents/skills/` when entering a specialized domain (`scene-3d`, `truco-rules`, `socket-contracts`, `quality-gates`, `architecture-guard`, `task-handoff`).


## LT-152BIS — confirmed visual-signal and camera supersession

The user-confirmed LT-152BIS supersedes the earlier human-only-private signal presentation and alternate gameplay POV rules: seated gameplay uses first-person only, with deliberate head turns rather than automatic director framing. Ordinary spectators use a fixed observer pose; LT-118 invited spectators retain their assigned fixed seats.

Accepted 2v2 gestures are public avatar animations visible to anyone whose camera can see the actor. Human clients must not decode signals into offscreen HUD text, audio, or ARIA announcements. The compatibility teammate packet remains restricted to the authorized teammate; only teammate bots consume its tactical interpretation. Opponent bots do not receive tactical knowledge from public gestures. Hidden hands and deck remain private. Public visual packets are inspectable by modified clients: this is visual discoverability, not cryptographic secrecy.
