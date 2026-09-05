import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GameActionResponse, GameErrorCode, PlayerGameView } from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("Socket Server Integration", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let clientA: ClientSocket;
  let clientB: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (clientA?.connected) clientA.disconnect();
    if (clientB?.connected) clientB.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => {
        serverInstance.httpServer.close(() => resolve());
      });
    });
  });

  it("should support end-to-end room creation, join, ready, start, play card, and view sanitization", async () => {
    clientA = ClientIO(serverUrl, { reconnection: false });
    clientB = ClientIO(serverUrl, { reconnection: false });

    await Promise.all([
      new Promise<void>((res) => clientA.on("connect", () => res())),
      new Promise<void>((res) => clientB.on("connect", () => res()))
    ]);

    // 1. Client A creates room
    const createRes: any = await new Promise((resolve) => {
      clientA.emit(
        "create_room",
        { displayName: "Gaucho A", targetScore: 15, mode: "1V1" },
        (res: any) => resolve(res)
      );
    });

    expect(createRes.success).toBe(true);
    expect(createRes.code).toBeDefined();
    const roomCode = createRes.code;

    // 2. Client B joins room
    const joinRes: any = await new Promise((resolve) => {
      clientB.emit(
        "join_room",
        { roomId: roomCode, displayName: "Gaucho B" },
        (res: any) => resolve(res)
      );
    });

    expect(joinRes.success).toBe(true);
    expect(joinRes.roomId).toBe(createRes.roomId);

    // 3. Prepare state update listeners
    let viewA: PlayerGameView | null = null;
    let viewB: PlayerGameView | null = null;

    const gameStartedPromise = Promise.all([
      new Promise<void>((res) => {
        clientA.on("game_state_updated", (view: PlayerGameView) => {
          viewA = view;
          res();
        });
      }),
      new Promise<void>((res) => {
        clientB.on("game_state_updated", (view: PlayerGameView) => {
          viewB = view;
          res();
        });
      })
    ]);

    // 4. Both set ready
    clientA.emit("set_ready", { ready: true });
    clientB.emit("set_ready", { ready: true });

    await gameStartedPromise;

    // 5. Verify sanitized views
    expect(viewA).not.toBeNull();
    expect(viewB).not.toBeNull();

    expect(viewA!.myHand).toHaveLength(3);
    expect(viewB!.myHand).toHaveLength(3);

    // Opponent cards are never sent to clientA
    const opponentInA = viewA!.players.find((p) => p.displayName === "Gaucho B")!;
    expect(opponentInA.cardCount).toBe(3);
    expect((opponentInA as any).cards).toBeUndefined();

    // 6. Test play card turn and ACK
    const turnPlayerSocket = viewA!.currentTurnPlayerId === createRes.playerId ? clientA : clientB;
    const currentView = viewA!.currentTurnPlayerId === createRes.playerId ? viewA! : viewB!;
    const cardToPlay = currentView.myHand[0];

    const actionId = `action_${Date.now()}_1`;
    const playAck: GameActionResponse = await new Promise((resolve) => {
      turnPlayerSocket.emit(
        "play_card",
        { cardId: cardToPlay.id, actionId },
        (res: GameActionResponse) => resolve(res)
      );
    });

    expect(playAck.success).toBe(true);
    expect(playAck.actionId).toBe(actionId);

    // 7. Verify Idempotency on repeated action
    const duplicateAck: GameActionResponse = await new Promise((resolve) => {
      turnPlayerSocket.emit(
        "play_card",
        { cardId: cardToPlay.id, actionId },
        (res: GameActionResponse) => resolve(res)
      );
    });

    expect(duplicateAck.success).toBe(false);
    if (!duplicateAck.success) {
      expect(duplicateAck.code).toBe(GameErrorCode.ACTION_ALREADY_PROCESSED);
    }
  });
});
