import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { GamePhase } from "@liars-truco/shared";
import {
  AuthProvider,
  authActions,
  hydrateAuthFromStorage,
  resetAuthForTesting,
  useAuth
} from "./useAuth";
import { AuthModal } from "../components/ui/AuthModal";
import { UserMenu } from "../components/ui/UserMenu";
import { LobbyView } from "../components/ui/LobbyView";
import { RoundOutcomeBanner } from "../components/ui/RoundOutcomeBanner";
import { useGameStore } from "../store/game-store";
import { recordMatchOutcome, resetPlayerStats } from "../lib/player-stats";

vi.mock("../store/game-store", async () => {
  const actual = await vi.importActual<typeof import("../store/game-store")>(
    "../store/game-store"
  );
  const hookedStore = Object.assign(
    <T,>(selector: (state: ReturnType<typeof actual.useGameStore.getState>) => T): T =>
      selector(actual.useGameStore.getState()),
    actual.useGameStore
  );
  return { ...actual, useGameStore: hookedStore };
});

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    }
  };
}

describe("LT-125 Guest-First Auth, Session Migration & Soft Gates", () => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    const localStorage = createMemoryStorage();
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      localStorage,
      location: { pathname: "/jugar", search: "", origin: "http://localhost:3000" }
    };
    resetPlayerStats();
    resetAuthForTesting();
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    resetAuthForTesting();
    (globalThis as unknown as { window: unknown }).window = originalWindow;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("generates and persists lt_guest_id and guestDisplayName in localStorage", () => {
    hydrateAuthFromStorage();
    const guestId = window.localStorage.getItem("lt_guest_id");
    expect(guestId).toBeTruthy();
    expect(guestId?.startsWith("lt_g_")).toBe(true);

    authActions.updateDisplayName("Mateo");
    expect(window.localStorage.getItem("lt_guest_display_name")).toBe("Mateo");
  });

  it("migrates guestId and playerStats snapshot via POST /auth/migrate on provider login", async () => {
    hydrateAuthFromStorage();
    authActions.updateDisplayName("Gaucho");
    recordMatchOutcome(true, true);

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        user: {
          id: "usr_google_123",
          displayName: "Gaucho",
          provider: "google",
          points: 1040,
          rankLabel: "Parroquiano"
        }
      })
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const user = await authActions.loginWithProvider("google");
    expect(user.id).toBe("usr_google_123");
    expect(user.provider).toBe("google");
    expect(user.points).toBe(1040);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.guestId).toBe(window.localStorage.getItem("lt_guest_id"));
    expect(body.provider).toBe("google");
    expect(body.displayName).toBe("Gaucho");
    expect(body.stats.matchesWon).toBe(1);
    expect(body.stats.envidos33Count).toBe(1);

    const persisted = JSON.parse(window.localStorage.getItem("lt_auth_user") || "{}");
    expect(persisted.id).toBe("usr_google_123");
  });

  it("falls back cleanly to local deterministic user when POST /auth/migrate is offline", async () => {
    hydrateAuthFromStorage();
    recordMatchOutcome(true, false);

    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("Network down")) as unknown as typeof fetch;

    const user = await authActions.loginWithEmail({
      email: "renzo@pulperia.ar",
      password: "secret123",
      displayName: "Don Renzo",
      mode: "register"
    });

    expect(user.id.startsWith("usr_local_")).toBe(true);
    expect(user.displayName).toBe("Don Renzo");
    expect(user.provider).toBe("email");
    expect(user.points).toBe(1025);
  });

  it("validates email and password before attempting email login", async () => {
    await expect(
      authActions.loginWithEmail({
        email: "invalid-email",
        password: "secret123",
        mode: "login"
      })
    ).rejects.toThrow("correo electrónico válido");

    await expect(
      authActions.loginWithEmail({
        email: "ok@pulperia.ar",
        password: "123",
        mode: "login"
      })
    ).rejects.toThrow("al menos 6 caracteres");
  });

  it("supports Soft Gate reason, Seguir como invitado deferred action, and logout preserving guestId", async () => {
    hydrateAuthFromStorage();
    const guestIdBefore = window.localStorage.getItem("lt_guest_id");
    const deferred = vi.fn();

    authActions.openAuthModal("Iniciá sesión para abrir salas privadas.", deferred);
    const modalHtml = renderToStaticMarkup(<AuthModal />);
    expect(modalHtml).toContain("Iniciá sesión para abrir salas privadas.");
    expect(modalHtml).toContain("Continuar con Google");
    expect(modalHtml).toContain("Continuar con Discord");
    expect(modalHtml).toContain("Email y Contraseña");
    expect(modalHtml).toContain("Seguir como invitado");

    authActions.continueAsGuest();
    expect(deferred).toHaveBeenCalledTimes(1);
    expect(renderToStaticMarkup(<AuthModal />)).toBe("");

    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    await authActions.loginWithProvider("discord");
    authActions.logout();

    expect(window.localStorage.getItem("lt_auth_user")).toBeNull();
    expect(window.localStorage.getItem("lt_guest_id")).toBe(guestIdBefore);
  });

  it("renders UserMenu for guest vs authenticated user and pre-fills readOnly alias in LobbyView", async () => {
    hydrateAuthFromStorage();
    const guestMenuHtml = renderToStaticMarkup(
      <AuthProvider>
        <UserMenu />
      </AuthProvider>
    );
    expect(guestMenuHtml).toContain("Invitado · Iniciar Sesión");

    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    authActions.updateDisplayName("Zorro");
    await authActions.loginWithProvider("google");

    const authMenuHtml = renderToStaticMarkup(<UserMenu />);
    expect(authMenuHtml).toContain("Zorro");
    expect(authMenuHtml).toContain("Parroquiano");

    const lobbyHtml = renderToStaticMarkup(<LobbyView />);
    expect(lobbyHtml).toContain('value="Zorro"');
    expect(lobbyHtml).toContain("readonly");
    expect(lobbyHtml).toContain("Editar");
  });

  it("renders non-invasive post-match guest sign-in banner on MATCH_END only for guests", async () => {
    hydrateAuthFromStorage();
    useGameStore.setState({
      playerId: "p1",
      gameState: {
        roomId: "r1",
        phase: GamePhase.MATCH_END,
        config: { targetScore: 15, mode: "1V1" },
        players: [
          {
            id: "p1",
            displayName: "Gaucho",
            teamId: "team_a",
            seat: 0,
            connected: true,
            ready: true,
            cardCount: 0
          }
        ],
        teams: [
          { id: "team_a", name: "Nosotros", playerIds: ["p1"], score: 15 },
          { id: "team_b", name: "Ellos", playerIds: ["p2"], score: 8 }
        ],
        dealerPlayerId: "p1",
        manoPlayerId: "p1",
        currentTurnPlayerId: null,
        myHand: [],
        currentRound: {
          roundNumber: 4,
          trickNumber: 2,
          tricks: [],
          currentTrickCards: [],
          roundWinnerTeamId: "team_a"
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
        roundNumber: 4,
        winnerTeamId: "team_a",
        version: 10,
        availableActions: {
          canPlayCard: false,
          playableCardIds: [],
          canCallEnvido: false,
          canCallRealEnvido: false,
          canCallFaltaEnvido: false,
          canCallTruco: false,
          canCallRetruco: false,
          canCallValeCuatro: false,
          canAcceptCall: false,
          canRejectCall: false,
          canFold: false
        }
      }
    });

    const guestOutcomeHtml = renderToStaticMarkup(<RoundOutcomeBanner />);
    expect(guestOutcomeHtml).toContain("¿Querés guardar esta partida?");
    expect(guestOutcomeHtml).toContain("Guardar progreso");

    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    await authActions.loginWithProvider("google");

    const authOutcomeHtml = renderToStaticMarkup(<RoundOutcomeBanner />);
    expect(authOutcomeHtml).not.toContain("¿Querés guardar esta partida?");
  });

  it("exposes live shared state through useAuth hook without requiring outer provider", () => {
    const Probe: React.FC = () => {
      const { user, guestSession } = useAuth();
      return (
        <div>
          {user ? `USER:${user.displayName}` : `GUEST:${guestSession.guestId || "pending"}`}
        </div>
      );
    };

    const guestProbe = renderToStaticMarkup(<Probe />);
    expect(guestProbe).toContain("GUEST:");
  });
});
