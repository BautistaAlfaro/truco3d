import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("Bot Match Simulation", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let socket: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (socket?.connected) socket.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => {
        serverInstance.httpServer.close(() => resolve());
      });
    });
  });

  it("should create room with bot, receive deals, and let bot play turns autonomously", async () => {
    socket = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((resolve) => socket.on("connect", () => resolve()));

    let humanHandLength = 0;
    let botPlayedCard = false;

    const botTurnPromise = new Promise<void>((resolve) => {
      socket.on("game_state_updated", (view: any) => {
        humanHandLength = view.myHand?.length || 0;

        // Verify bot is registered
        const bot = view.players?.find((p: any) => p.id === "bot_gaucho");
        expect(bot).toBeDefined();

        // If bot called something, accept it to continue
        if (view.availableActions?.canAcceptCall) {
          socket.emit("accept_call", { actionId: `human_acc_${Date.now()}` });
          return;
        }

        // If it's human's turn, play a card
        if (view.availableActions?.canPlayCard && view.availableActions?.playableCardIds?.length > 0 && !botPlayedCard) {
          const cardId = view.availableActions.playableCardIds[0];
          socket.emit("play_card", { cardId, actionId: `human_card_${Date.now()}` });
        }
      });

      socket.on("domain_event", (ev: any) => {
        if (ev.type === "CARD_PLAYED" && ev.playerId === "bot_gaucho") {
          botPlayedCard = true;
          resolve();
        }
      });
    });

    const createRes: any = await new Promise((resolve) => {
      socket.emit(
        "create_room_with_bot",
        // This test requires a card turn; high-tier Falta can legally end the match before any card.
        { displayName: "Gaucho Humano", targetScore: 15, botTier: "ASTUTO" },
        (res: any) => resolve(res)
      );
    });

    expect(createRes.success).toBe(true);
    expect(createRes.roomId).toBeDefined();
    expect(createRes.botProfiles).toHaveLength(1);
    expect(createRes.botProfiles[0].tier).toBe("ASTUTO");

    // Wait for bot to play its turn
    await botTurnPromise;

    expect(humanHandLength).toBeGreaterThan(0);
    expect(botPlayedCard).toBe(true);

    socket.disconnect();
  });

  it("should create 2v2 room with 3 bots and play turns among all participants", async () => {
    socket = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((resolve) => socket.on("connect", () => resolve()));

    let totalPlayers = 0;
    let botTurnOccurred = false;

    const botTurnPromise = new Promise<void>((resolve) => {
      socket.on("game_state_updated", (view: any) => {
        totalPlayers = view.players?.length || 0;

        // If human can play, play first card
        if (view.availableActions?.canPlayCard && view.availableActions?.playableCardIds?.length > 0) {
          const cardId = view.availableActions.playableCardIds[0];
          socket.emit("play_card", { cardId, actionId: `human_card_2v2_${Date.now()}` });
        }
      });

      socket.on("domain_event", (ev: any) => {
        if (ev.type === "CARD_PLAYED" && String(ev.playerId).startsWith("bot_")) {
          botTurnOccurred = true;
          resolve();
        }
      });
    });

    const createRes: any = await new Promise((resolve) => {
      socket.emit(
        "create_room_with_bot",
        { displayName: "Gaucho 2v2", targetScore: 15, mode: "2V2" },
        (res: any) => resolve(res)
      );
    });

    expect(createRes.success).toBe(true);

    await botTurnPromise;

    expect(totalPlayers).toBe(4);
    expect(botTurnOccurred).toBe(true);

    socket.disconnect();
  });
});
