import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calculateEnvido, PlayerGameView } from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-064 — La Mano Perfecta (DEMO_GUIDED_MATCH)", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let client: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (client?.connected) client.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => {
        serverInstance.httpServer.close(() => resolve());
      });
    });
  });

  it("deals 1_espada, 7_espada, 6_espada (33 Envido) with zero duplicates across all 4 players and supports guided Falta Envido + Truco", async () => {
    client = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((res) => client.on("connect", () => res()));

    const latestStates: PlayerGameView[] = [];
    client.on("game_state_updated", (view: PlayerGameView) => {
      latestStates.push(view);
    });

    const createRes: any = await new Promise((resolve) => {
      client.emit("create_demo_room", { displayName: "Aprendiz" }, (res: any) => resolve(res));
    });

    expect(createRes.success).toBe(true);
    expect(createRes.roomKind).toBe("DEMO_GUIDED_MATCH");

    // Wait for initial game_state
    await new Promise<void>((resolve) => {
      const check = () => {
        if (latestStates.length > 0) return resolve();
        setTimeout(check, 20);
      };
      check();
    });

    const initialView = latestStates[latestStates.length - 1];
    expect(initialView.players.length).toBe(4);
    expect(initialView.myHand.map((c) => c.id)).toEqual(["1_espada", "7_espada", "6_espada"]);
    expect(calculateEnvido(initialView.myHand)).toBe(33);

    // Verify zero duplicate cards in the authoritative room engine
    const room = serverInstance.roomManager.findRoom(createRes.roomId)!;
    expect(room.roomKind).toBe("DEMO_GUIDED_MATCH");
    const internalState = room.engine!.getState();
    const allDealtIds = Object.values(internalState.hands)
      .flat()
      .map((c) => c.id);
    expect(allDealtIds.length).toBe(12);
    expect(new Set(allDealtIds).size).toBe(12);
    for (const player of internalState.players.filter(player => player.id !== createRes.playerId)) {
      expect(calculateEnvido(internalState.hands[player.id])).toBeLessThan(33);
    }

    // Wait until it's the human's turn after the mano bot's first card.
    await new Promise<void>((resolve) => {
      const check = () => {
        const last = latestStates[latestStates.length - 1];
        if (last.currentTurnPlayerId === createRes.playerId) return resolve();
        setTimeout(check, 50);
      };
      check();
    });

    const humanTurnView = latestStates[latestStates.length - 1];
    expect(humanTurnView.currentRound.currentTrickCards).toHaveLength(3);
    expect(humanTurnView.currentRound.currentTrickCards.map((card) => card.playerId)).not.toContain(createRes.playerId);
    expect(humanTurnView.availableActions.canCallEnvido).toBe(true);

    // Human calls Envido before playing their own first card; the demo bot accepts.
    const envidoAck: any = await new Promise((resolve) => {
      client.emit("call_envido", { actionId: "demo_envido_1" }, (res: any) => resolve(res));
    });
    expect(envidoAck.success).toBe(true);

    await new Promise<void>((resolve) => {
      const check = () => {
        const last = latestStates[latestStates.length - 1];
        if (last.envido.status === "ACCEPTED") return resolve();
        setTimeout(check, 50);
      };
      check();
    });

    const afterEnvido = latestStates[latestStates.length - 1];
    expect(afterEnvido.envido.winnerPlayerId).toBe(createRes.playerId);
    expect(afterEnvido.teams.find((t) => t.id === "team_a")!.score).toBe(2);

    // Human calls Truco -> DemoBotPolicy accepts
    const trucoAck: any = await new Promise((resolve) => {
      client.emit("call_truco", { actionId: "demo_truco_1" }, (res: any) => resolve(res));
    });
    expect(trucoAck.success).toBe(true);

    await new Promise<void>((resolve) => {
      const check = () => {
        const last = latestStates[latestStates.length - 1];
        if (last.truco.level === "TRUCO" && last.truco.status === "ACCEPTED") return resolve();
        setTimeout(check, 50);
      };
      check();
    });
  }, 15000);
});
