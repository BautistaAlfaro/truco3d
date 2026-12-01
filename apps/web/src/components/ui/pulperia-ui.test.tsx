import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { GamePhase, PlayerGameView } from "@liars-truco/shared";
import { useGameStore } from "../../store/game-store";
import { LobbyView } from "./LobbyView";
import { ActionPanel } from "./ActionPanel";
import { ScoreBoard } from "./ScoreBoard";
import { PovSwitcher } from "./PovSwitcher";
import { SignalRadialMenu } from "./SignalRadialMenu";
import { ChatSidebar } from "./ChatSidebar";
import { RoundOutcomeBanner } from "./RoundOutcomeBanner";
import { CharacterSelectorModal } from "./CharacterSelectorModal";

vi.mock("../../store/game-store", async () => {
  const actual = await vi.importActual<typeof import("../../store/game-store")>(
    "../../store/game-store"
  );
  const hookedStore = Object.assign(
    <T,>(selector: (state: ReturnType<typeof actual.useGameStore.getState>) => T): T =>
      selector(actual.useGameStore.getState()),
    actual.useGameStore
  );
  return { ...actual, useGameStore: hookedStore };
});

vi.mock("../../presentation/AudioManager", () => ({
  audioManager: {
    playUiClick: vi.fn(),
    playSignalWheelOpen: vi.fn(),
    playSignalSent: vi.fn(),
    playSignalReceived: vi.fn(),
    getAllVolumes: () => ({
      MASTER: 0.85,
      MUSIC: 0.5,
      AMBIENT: 0.4,
      SFX: 0.8,
      VOICE: 0.9,
      UI: 0.6
    }),
    getMemeVolume: () => 0.38
  }
}));

function makeBaseGameState(
  overrides: Partial<PlayerGameView> = {}
): PlayerGameView {
  return {
    roomId: "room-1",
    phase: GamePhase.PLAYING_HAND,
    config: { targetScore: 15, mode: "1V1" },
    players: [
      {
        id: "p1",
        displayName: "Gaucho",
        teamId: "team_a",
        seat: 0,
        connected: true,
        ready: true,
        cardCount: 3
      },
      {
        id: "p2",
        displayName: "Don Renzo",
        teamId: "team_b",
        seat: 1,
        connected: true,
        ready: true,
        cardCount: 3
      }
    ],
    teams: [
      { id: "team_a", name: "Nosotros", playerIds: ["p1"], score: 7 },
      { id: "team_b", name: "Ellos", playerIds: ["p2"], score: 4 }
    ],
    dealerPlayerId: "p2",
    manoPlayerId: "p1",
    currentTurnPlayerId: "p1",
    myHand: [],
    currentRound: {
      roundNumber: 2,
      trickNumber: 3,
      tricks: [
        {
          trickNumber: 1,
          cards: [],
          winnerPlayerId: "p1",
          winnerTeamId: "team_a"
        },
        {
          trickNumber: 2,
          cards: [],
          winnerPlayerId: null,
          winnerTeamId: "TIE"
        }
      ],
      currentTrickCards: [],
      roundWinnerTeamId: null
    },
    envido: {
      status: "IDLE",
      calls: [],
      callerPlayerId: null,
      callerTeamId: null,
      responderTeamId: null,
      pointsAtStake: 0,
      pointsIfDeclined: 0,
      pointsAwardedToTeamId: null,
      winnerPlayerId: null,
      declaredValues: {}
    },
    truco: {
      level: "NONE",
      status: "IDLE",
      calledByPlayerId: null,
      calledByTeamId: null,
      awaitingResponseFromTeamId: null,
      pointsAtStake: 1,
      pointsIfDeclined: 1
    },
    pendingCall: null,
    punishment: null,
    roundNumber: 2,
    winnerTeamId: null,
    version: 1,
    availableActions: {
      canPlayCard: true,
      playableCardIds: [],
      canCallEnvido: true,
      canCallRealEnvido: false,
      canCallFaltaEnvido: false,
      canCallTruco: true,
      canCallRetruco: false,
      canCallValeCuatro: false,
      canAcceptCall: false,
      canRejectCall: false,
      canFold: true
    },
    ...overrides
  };
}

describe("Pulpería Noir UI Components (SSR & State Contracts)", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useGameStore.setState({
      connected: true,
      playerId: "p1",
      activePov: 1,
      isSettingsOpen: false,
      isChatOpen: false,
      isSignalMenuOpen: false,
      isCharacterModalOpen: false
    });
  });

  it("renders LANDING title screen with all required CTAs", () => {
    const html = renderToStaticMarkup(<LobbyView />);
    expect(html).toContain("LIAR&#x27;S TRUCO");
    expect(html).toContain("JUGAR AHORA");
    expect(html).toContain("1v1 Clásico");
    expect(html).toContain("2v2 Señas");
    expect(html).toContain("Crear Sala");
    expect(html).toContain("Unirse");
    expect(html).toContain("Explorar Mesas Abiertas");
    expect(html).toContain("Configuración");
  });

  it("renders MENU waiting room with mode/points selectors, seats, copy badge, and ready CTA", () => {
    useGameStore.setState({
      roomId: "r1",
      roomCode: "XY98ZT",
      playerId: "p1",
      lobbyInfo: {
        roomId: "r1",
        code: "XY98ZT",
        status: "LOBBY",
        config: { targetScore: 30, mode: "2V2" },
        players: [
          {
            id: "p1",
            displayName: "Santos",
            teamId: "team_a",
            seat: 0,
            connected: true,
            ready: false
          }
        ]
      }
    });

    const html = renderToStaticMarkup(<LobbyView />);
    expect(html).toContain("XY98ZT");
    expect(html).toContain("Copiar");
    expect(html).toContain("1v1 Mano");
    expect(html).toContain("2v2 Parejas");
    expect(html).toContain("15 Puntos");
    expect(html).toContain("30 Puntos");
    expect(html).toContain("Santos");
    expect(html).toContain("1/4 Sentados");
    expect(html).toContain("Listo / Iniciar Partida");
  });

  it("ActionPanel strictly reflects availableActions and shows caller context", () => {
    useGameStore.setState({
      gameState: makeBaseGameState({
        availableActions: {
          canPlayCard: false,
          playableCardIds: [],
          canCallEnvido: false,
          canCallRealEnvido: false,
          canCallFaltaEnvido: false,
          canCallTruco: false,
          canCallRetruco: false,
          canCallValeCuatro: false,
          canAcceptCall: true,
          canRejectCall: true,
          canFold: false
        },
        truco: {
          level: "TRUCO",
          status: "PENDING_RESPONSE",
          calledByPlayerId: "p2",
          calledByTeamId: "team_b",
          awaitingResponseFromTeamId: "team_a",
          pointsAtStake: 2,
          pointsIfDeclined: 1
        },
        pendingCall: { type: "TRUCO", call: "TRUCO" }
      })
    });

    const html = renderToStaticMarkup(<ActionPanel />);
    expect(html).toContain("QUIERO");
    expect(html).toContain("NO QUIERO");
    expect(html).toContain("Don Renzo cantó Truco");
    expect(html).toContain("2 pts");
    expect(html).not.toContain(">TRUCO<");
    expect(html).not.toContain(">ENVIDO<");
    expect(html).not.toContain("AL MAZO");
    expect(html).not.toContain("SEÑAS");
  });

  it("ScoreBoard renders active turn, explicit trick winners (Nosotros/Parda), and stake badges", () => {
    useGameStore.setState({
      roomCode: "MESA01",
      gameState: makeBaseGameState({
        currentTurnPlayerId: "p2",
        truco: {
          level: "RETRUCO",
          status: "ACCEPTED",
          calledByPlayerId: "p2",
          calledByTeamId: "team_b",
          awaitingResponseFromTeamId: null,
          pointsAtStake: 3,
          pointsIfDeclined: 2
        },
        envido: {
          status: "ACCEPTED",
          calls: ["ENVIDO"],
          callerPlayerId: "p1",
          callerTeamId: "team_a",
          responderTeamId: "team_b",
          pointsAtStake: 2,
          pointsIfDeclined: 1,
          pointsAwardedToTeamId: "team_a",
          winnerPlayerId: "p1",
          declaredValues: { p1: 31, p2: 26 }
        }
      })
    });

    const html = renderToStaticMarkup(<ScoreBoard />);
    expect(html).toContain("Turno de Don Renzo");
    expect(html).toContain("NOSOTROS");
    expect(html).toContain("ELLOS");
    expect(html).toContain("Baza 1: Ganada por Nosotros");
    expect(html).toContain("Baza 2: Parda (Empate)");
    expect(html).toContain("Parda");
    expect(html).toContain("En juego");
    expect(html).toContain("Retruco · 3 pts");
    expect(html).toContain("Envido Nos (+2)");
  });

  it("PovSwitcher exposes only seated first-person guidance", () => {
    const html = renderToStaticMarkup(<PovSwitcher />);
    expect(html).toContain("Primera persona");
    expect(html).toContain("hidden sm:block");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Cinematográfica");
    expect(html).not.toContain("Táctica");
  });

  it("SignalRadialMenu stays hidden in 1V1 even if flag is set, and renders in 2V2", () => {
    useGameStore.setState({
      isSignalMenuOpen: true,
      gameState: makeBaseGameState({ config: { targetScore: 15, mode: "1V1" } })
    });
    expect(renderToStaticMarkup(<SignalRadialMenu />)).toBe("");

    useGameStore.setState({
      isSignalMenuOpen: true,
      gameState: makeBaseGameState({ config: { targetScore: 15, mode: "2V2" } })
    });
    const html2v2 = renderToStaticMarkup(<SignalRadialMenu />);
    expect(html2v2).toContain("Rueda de Señas del Truco");
    expect(html2v2).toContain("Guiño");
  });

  it("ChatSidebar and RoundOutcomeBanner render concisely with declared Envido values", () => {
    useGameStore.setState({
      isChatOpen: true,
      chatMessages: [
        {
          id: "m1",
          senderId: "system",
          senderDisplayName: "SISTEMA",
          text: "[TRUCO] Don Renzo cantó Truco.",
          timestamp: 1,
          isSystem: true
        }
      ],
      gameState: makeBaseGameState({
        phase: GamePhase.ROUND_END,
        currentRound: {
          roundNumber: 2,
          trickNumber: 2,
          tricks: [
            {
              trickNumber: 1,
              cards: [],
              winnerPlayerId: "p1",
              winnerTeamId: "team_a"
            },
            {
              trickNumber: 2,
              cards: [],
              winnerPlayerId: "p1",
              winnerTeamId: "team_a"
            }
          ],
          currentTrickCards: [],
          roundWinnerTeamId: "team_a"
        },
        envido: {
          status: "ACCEPTED",
          calls: ["ENVIDO"],
          callerPlayerId: "p1",
          callerTeamId: "team_a",
          responderTeamId: "team_b",
          pointsAtStake: 2,
          pointsIfDeclined: 1,
          pointsAwardedToTeamId: "team_a",
          winnerPlayerId: "p1",
          declaredValues: { p1: 31, p2: 26 }
        }
      })
    });

    const chatHtml = renderToStaticMarkup(<ChatSidebar />);
    expect(chatHtml).toContain("TRUCO");
    expect(chatHtml).toContain("Don Renzo cantó Truco.");

    const bannerHtml = renderToStaticMarkup(<RoundOutcomeBanner />);
    expect(bannerHtml).toContain("¡MANO GANADA!");
    expect(bannerHtml).toContain("Gaucho: 31");
    expect(bannerHtml).toContain("Don Renzo: 26");
  });

  it("CharacterSelectorModal restricts selection to Don Renzo V3 and hides pop-culture roster", () => {
    useGameStore.setState({
      isCharacterModalOpen: true,
      currentScreen: "GAME_TABLE",
      seatCharacters: {
        partner: "el_zorro",
        rivalLeft: "el_chancho",
        rivalRight: "el_chancho"
      }
    });

    const html = renderToStaticMarkup(<CharacterSelectorModal />);
    expect(html).toContain("Don Renzo V3");
    expect(html).toContain("Don Carmelo");
    expect(html).toContain("El Chancho");
    expect(html).toContain("Próximamente");
    expect(html).not.toContain("Goku");
    expect(html).not.toContain("Spider-Man");
    expect(html).not.toContain("Pikachu");
  });
});
