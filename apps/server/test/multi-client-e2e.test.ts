import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  GameActionResponse,
  GamePhase,
  PlayerGameView,
  SignalType,
  TeammateSignalEvent
} from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

interface ClientHandle {
  socket: ClientSocket;
  playerId: string;
  teamId: string;
  seat: number;
  latestView: PlayerGameView | null;
  allViews: PlayerGameView[];
  signalsReceived: TeammateSignalEvent[];
  onStateListeners: Set<() => void>;
}

describe("Multi-Client Real E2E Matches 1v1 & 2v2 Without Bots (LT-045)", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  const openSockets: ClientSocket[] = [];
  const previousDelayEnv = process.env.ROUND_ADVANCE_DELAY_MS;

  beforeAll(async () => {
    process.env.ROUND_ADVANCE_DELAY_MS = "25";
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (previousDelayEnv === undefined) {
      delete process.env.ROUND_ADVANCE_DELAY_MS;
    } else {
      process.env.ROUND_ADVANCE_DELAY_MS = previousDelayEnv;
    }

    for (const sock of openSockets) {
      if (sock.connected) sock.disconnect();
    }
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => {
        serverInstance.httpServer.close(() => resolve());
      });
    });
  });

  const emitAck = <TRes = any>(
    socket: ClientSocket,
    event: string,
    payload: unknown
  ): Promise<TRes> => {
    return new Promise<TRes>((resolve) => {
      socket.emit(event, payload, (res: TRes) => resolve(res));
    });
  };

  const attachHandle = async (socket: ClientSocket, joinRes: any): Promise<ClientHandle> => {
    const handle: ClientHandle = {
      socket,
      playerId: joinRes.playerId,
      teamId: joinRes.teamId,
      seat: joinRes.seat,
      latestView: null,
      allViews: [],
      signalsReceived: [],
      onStateListeners: new Set()
    };

    socket.on("game_state_updated", (view: PlayerGameView) => {
      // Strict privacy invariant: no public player DTO may leak hidden cards
      for (const pubPlayer of view.players) {
        expect("myHand" in (pubPlayer as any)).toBe(false);
        expect("hand" in (pubPlayer as any)).toBe(false);
        expect("cards" in (pubPlayer as any)).toBe(false);
      }
      handle.latestView = view;
      handle.allViews.push(view);
      for (const listener of handle.onStateListeners) {
        listener();
      }
    });

    socket.on("teammate_signal", (ev: TeammateSignalEvent) => {
      handle.signalsReceived.push(ev);
    });

    return handle;
  };

  const connectRaw = async (): Promise<ClientSocket> => {
    const sock = ClientIO(serverUrl, { reconnection: false });
    openSockets.push(sock);
    await new Promise<void>((res) => sock.on("connect", () => res()));
    return sock;
  };

  const waitForAll = async (
    handles: ClientHandle[],
    predicate: (views: PlayerGameView[]) => boolean,
    timeoutMs = 5000
  ): Promise<PlayerGameView[]> => {
    const getViews = (): PlayerGameView[] | null => {
      const views = handles.map((h) => h.latestView);
      if (views.some((v) => v === null)) return null;
      return views as PlayerGameView[];
    };

    const current = getViews();
    if (current && predicate(current)) {
      return current;
    }

    return new Promise<PlayerGameView[]>((resolve, reject) => {
      const listeners: Array<{ handle: ClientHandle; fn: () => void }> = [];
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("Timed out waiting for synchronized client game_state_updated views"));
      }, timeoutMs);

      const cleanup = () => {
        clearTimeout(timer);
        for (const item of listeners) {
          item.handle.onStateListeners.delete(item.fn);
        }
      };

      const check = () => {
        const latest = getViews();
        if (latest && predicate(latest)) {
          cleanup();
          resolve(latest);
        }
      };

      for (const h of handles) {
        h.onStateListeners.add(check);
        listeners.push({ handle: h, fn: check });
      }
    });
  };

  const assertViewsConsistentAndPrivate = (handles: ClientHandle[]): void => {
    const views = handles.map((h) => h.latestView!);
    const baseVersion = views[0].version;
    const baseScores = views[0].teams.map((t) => `${t.id}:${t.score}`).join("|");
    const seenCardIds = new Set<string>();

    for (let i = 0; i < handles.length; i++) {
      const v = views[i];
      expect(v.version).toBe(baseVersion);
      expect(v.teams.map((t) => `${t.id}:${t.score}`).join("|")).toBe(baseScores);
      expect(v.players).toHaveLength(handles.length);

      for (const card of v.myHand) {
        expect(seenCardIds.has(card.id)).toBe(false);
        seenCardIds.add(card.id);
      }
    }
  };

  it("plays a complete 1v1 human-only match to 15 points with Envido, Truco, Fold, card play & round rotation", async () => {
    const sock0 = await connectRaw();
    const sock1 = await connectRaw();

    const createRes = await emitAck(sock0, "create_room", {
      displayName: "GauchoUno",
      targetScore: 15,
      mode: "1V1"
    });
    expect(createRes.success).toBe(true);

    const joinRes = await emitAck(sock1, "join_room", {
      roomId: createRes.code,
      displayName: "GauchoDos"
    });
    expect(joinRes.success).toBe(true);

    const h0 = await attachHandle(sock0, createRes);
    const h1 = await attachHandle(sock1, joinRes);
    const handles = [h0, h1];

    await emitAck(sock0, "set_ready", { ready: true });
    await emitAck(sock1, "set_ready", { ready: true });

    let views = await waitForAll(
      handles,
      (vs) => vs.every((v) => v.roundNumber === 1 && v.phase === GamePhase.PLAYING_HAND)
    );
    assertViewsConsistentAndPrivate(handles);

    const seenManoIds: string[] = [];
    let actionCounter = 0;
    const nextActionId = () => `e2e_1v1_${++actionCounter}`;

    let safetySteps = 0;
    while (views[0].phase !== GamePhase.MATCH_END) {
      safetySteps++;
      expect(safetySteps).toBeLessThan(200);

      if (views[0].phase === GamePhase.ROUND_END) {
        const finishedRound = views[0].roundNumber;
        views = await waitForAll(
          handles,
          (vs) =>
            vs.every(
              (v) => v.phase === GamePhase.MATCH_END || (v.roundNumber > finishedRound && v.phase === GamePhase.PLAYING_HAND)
            )
        );
        assertViewsConsistentAndPrivate(handles);
        continue;
      }

      const currentView = views[0];
      const roundNum = currentView.roundNumber;
      if (seenManoIds.length < roundNum && currentView.manoPlayerId) {
        seenManoIds.push(currentView.manoPlayerId);
      }

      const prevVersion = currentView.version;

      // Exercise different call paths across rounds deterministically
      if (currentView.pendingCall !== null) {
        const responder = handles.find((h) => h.latestView!.availableActions.canAcceptCall);
        expect(responder).toBeDefined();
        const eventName =
          roundNum === 2 && currentView.pendingCall.type === "TRUCO" ? "reject_call" : "accept_call";
        const ack: GameActionResponse = await emitAck(responder!.socket, eventName, {
          actionId: nextActionId()
        });
        expect(ack.success).toBe(true);
      } else {
        const activeHandle = handles.find((h) => h.playerId === currentView.currentTurnPlayerId);
        expect(activeHandle).toBeDefined();
        const activeActions = activeHandle!.latestView!.availableActions;

        if (roundNum === 1 && activeActions.canCallEnvido) {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_envido", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (roundNum === 1 && activeActions.canCallTruco && currentView.envido.status !== "IDLE") {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_truco", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (roundNum === 2 && activeActions.canCallTruco) {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_truco", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (roundNum === 3 && activeActions.canFold) {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "fold", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else {
          if (roundNum >= 4 && activeActions.canCallTruco && Math.random() < 0.5) {
            const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_truco", {
              actionId: nextActionId()
            });
            expect(ack.success).toBe(true);
          } else {
            const cardId = activeActions.playableCardIds[0];
            expect(cardId).toBeDefined();
            const ack: GameActionResponse = await emitAck(activeHandle!.socket, "play_card", {
              cardId,
              actionId: nextActionId()
            });
            expect(ack.success).toBe(true);
          }
        }
      }

      views = await waitForAll(handles, (vs) => vs.every((v) => v.version > prevVersion));
      assertViewsConsistentAndPrivate(handles);
    }

    expect(views[0].phase).toBe(GamePhase.MATCH_END);
    expect(views[1].phase).toBe(GamePhase.MATCH_END);
    expect(views[0].winnerTeamId).toBe(views[1].winnerTeamId);
    expect(views[0].winnerTeamId).not.toBeNull();
    expect(Math.max(...views[0].teams.map((t) => t.score))).toBeGreaterThanOrEqual(15);
    expect(views[0].roundNumber).toBeGreaterThan(1);
    // Dealer & mano must alternate between rounds
    expect(seenManoIds[0]).not.toBe(seenManoIds[1]);
  });

  it("plays a complete 2v2 human-only match (4 sockets) to 15 points with escalation, signals & full sync", async () => {
    const sockets = await Promise.all([connectRaw(), connectRaw(), connectRaw(), connectRaw()]);

    const createRes = await emitAck(sockets[0], "create_room", {
      displayName: "Zorro0",
      targetScore: 15,
      mode: "2V2"
    });
    expect(createRes.success).toBe(true);

    const joins = await Promise.all([
      emitAck(sockets[1], "join_room", { roomId: createRes.code, displayName: "Zorro1" }),
      emitAck(sockets[2], "join_room", { roomId: createRes.code, displayName: "Zorro2" }),
      emitAck(sockets[3], "join_room", { roomId: createRes.code, displayName: "Zorro3" })
    ]);
    expect(joins.every((j) => j.success)).toBe(true);

    const handles = await Promise.all([
      attachHandle(sockets[0], createRes),
      attachHandle(sockets[1], joins[0]),
      attachHandle(sockets[2], joins[1]),
      attachHandle(sockets[3], joins[2])
    ]);

    await Promise.all(sockets.map((s) => emitAck(s, "set_ready", { ready: true })));

    let views = await waitForAll(
      handles,
      (vs) => vs.every((v) => v.roundNumber === 1 && v.phase === GamePhase.PLAYING_HAND)
    );
    assertViewsConsistentAndPrivate(handles);

    // Send private signal in 2v2 and assert zero leak to rivals
    const teammate = handles.find((h) => h.teamId === handles[0].teamId && h.playerId !== handles[0].playerId)!;
    const opponents = handles.filter((h) => h.teamId !== handles[0].teamId);
    expect(teammate).toBeDefined();
    expect(opponents).toHaveLength(2);

    const teammateGotSignal = new Promise<void>((resolve) => {
      if (teammate.signalsReceived.length > 0) {
        resolve();
        return;
      }
      teammate.socket.once("teammate_signal", () => resolve());
    });

    const sigAck = await emitAck(sockets[0], "send_signal", { signal: SignalType.EYEBROWS });
    expect(sigAck.success).toBe(true);
    await teammateGotSignal;
    await new Promise((r) => setTimeout(r, 40));

    expect(teammate.signalsReceived).toHaveLength(1);
    expect(teammate.signalsReceived[0].signal).toBe(SignalType.EYEBROWS);
    expect(opponents[0].signalsReceived).toHaveLength(0);
    expect(opponents[1].signalsReceived).toHaveLength(0);

    let actionCounter = 0;
    const nextActionId = () => `e2e_2v2_${++actionCounter}`;
    let escalatedInRound1 = false;

    let safetySteps = 0;
    while (views[0].phase !== GamePhase.MATCH_END) {
      safetySteps++;
      expect(safetySteps).toBeLessThan(300);

      if (views[0].phase === GamePhase.ROUND_END) {
        const finishedRound = views[0].roundNumber;
        views = await waitForAll(
          handles,
          (vs) =>
            vs.every(
              (v) => v.phase === GamePhase.MATCH_END || (v.roundNumber > finishedRound && v.phase === GamePhase.PLAYING_HAND)
            )
        );
        assertViewsConsistentAndPrivate(handles);
        continue;
      }

      const currentView = views[0];
      const prevVersion = currentView.version;

      if (currentView.pendingCall !== null) {
        const retrucoCaller = handles.find((h) => h.latestView!.availableActions.canCallRetruco);
        const valeCuatroCaller = handles.find((h) => h.latestView!.availableActions.canCallValeCuatro);
        const responder = handles.find((h) => h.latestView!.availableActions.canAcceptCall);

        if (currentView.roundNumber === 1 && currentView.truco.level === "TRUCO" && retrucoCaller) {
          const ack: GameActionResponse = await emitAck(retrucoCaller.socket, "call_retruco", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (currentView.roundNumber === 1 && currentView.truco.level === "RETRUCO" && valeCuatroCaller) {
          const ack: GameActionResponse = await emitAck(valeCuatroCaller.socket, "call_vale_cuatro", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
          escalatedInRound1 = true;
        } else {
          expect(responder).toBeDefined();
          const ack: GameActionResponse = await emitAck(responder!.socket, "accept_call", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        }
      } else {
        const activeHandle = handles.find((h) => h.playerId === currentView.currentTurnPlayerId);
        expect(activeHandle).toBeDefined();
        const activeActions = activeHandle!.latestView!.availableActions;

        if (currentView.roundNumber === 1 && activeActions.canCallRealEnvido) {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_real_envido", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (currentView.roundNumber === 1 && activeActions.canCallTruco && currentView.envido.status !== "IDLE") {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_truco", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else if (currentView.roundNumber >= 2 && activeActions.canCallTruco) {
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "call_truco", {
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        } else {
          const cardId = activeActions.playableCardIds[0];
          expect(cardId).toBeDefined();
          const ack: GameActionResponse = await emitAck(activeHandle!.socket, "play_card", {
            cardId,
            actionId: nextActionId()
          });
          expect(ack.success).toBe(true);
        }
      }

      views = await waitForAll(handles, (vs) => vs.every((v) => v.version > prevVersion));
      assertViewsConsistentAndPrivate(handles);
    }

    expect(escalatedInRound1).toBe(true);
    for (const v of views) {
      expect(v.phase).toBe(GamePhase.MATCH_END);
      expect(v.winnerTeamId).toBe(views[0].winnerTeamId);
      expect(v.winnerTeamId).not.toBeNull();
    }
    expect(Math.max(...views[0].teams.map((t) => t.score))).toBeGreaterThanOrEqual(15);
  });
});
