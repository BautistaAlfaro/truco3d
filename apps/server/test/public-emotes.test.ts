import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  GameErrorCode,
  PlayerGameView,
  PublicEmoteEvent,
  PublicEmoteType
} from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("Public Emotes PresentationEvent Contract (LT-049 & LT-050)", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  const openSockets: ClientSocket[] = [];

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    for (const sock of openSockets) {
      if (sock.connected) sock.disconnect();
    }
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => {
        serverInstance.httpServer.close(() => resolve());
      });
    });
  });

  const connectClient = async (): Promise<ClientSocket> => {
    const sock = ClientIO(serverUrl, { reconnection: false });
    openSockets.push(sock);
    await new Promise<void>((res) => sock.on("connect", () => res()));
    return sock;
  };

  it("rejects send_emote in LOBBY, broadcasts in 1v1 active match, and enforces 2500ms cooldown", async () => {
    const c0 = await connectClient();
    const c1 = await connectClient();

    const createRes: any = await new Promise((res) =>
      c0.emit("create_room", { displayName: "DonRenzo", targetScore: 15, mode: "1V1" }, res)
    );
    expect(createRes.success).toBe(true);

    const joinRes: any = await new Promise((res) =>
      c1.emit("join_room", { roomId: createRes.code, displayName: "RivalUno" }, res)
    );
    expect(joinRes.success).toBe(true);

    // Must fail in LOBBY phase
    const lobbyEmoteAck: any = await new Promise((res) =>
      c0.emit("send_emote", { emote: PublicEmoteType.LAUGH }, res)
    );
    expect(lobbyEmoteAck.success).toBe(false);
    expect(lobbyEmoteAck.code).toBe(GameErrorCode.INVALID_GAME_PHASE);

    let viewBefore: PlayerGameView | null = null;
    let stateUpdatesAfterStart = 0;
    const started = Promise.all([
      new Promise<void>((res) => c0.once("game_state_updated", (v) => { viewBefore = v; res(); })),
      new Promise<void>((res) => c1.once("game_state_updated", () => res()))
    ]);

    c0.emit("set_ready", { ready: true });
    c1.emit("set_ready", { ready: true });
    await started;

    c0.on("game_state_updated", () => { stateUpdatesAfterStart++; });

    const emotes0: PublicEmoteEvent[] = [];
    const emotes1: PublicEmoteEvent[] = [];
    const receivedBoth = Promise.all([
      new Promise<void>((res) => c0.once("public_emote", (ev: PublicEmoteEvent) => { emotes0.push(ev); res(); })),
      new Promise<void>((res) => c1.once("public_emote", (ev: PublicEmoteEvent) => { emotes1.push(ev); res(); }))
    ]);

    const emoteAck: any = await new Promise((res) =>
      c0.emit("send_emote", { emote: PublicEmoteType.RAISE_GLASS }, res)
    );
    expect(emoteAck.success).toBe(true);
    await receivedBoth;

    expect(emotes0).toHaveLength(1);
    expect(emotes1).toHaveLength(1);
    expect(emotes0[0].emote).toBe(PublicEmoteType.RAISE_GLASS);
    expect(emotes1[0].senderPlayerId).toBe(createRes.playerId);
    expect(emotes1[0].senderDisplayName).toBe("DonRenzo");

    // Must NOT trigger GameEngine state updates or card leaks
    await new Promise((r) => setTimeout(r, 50));
    expect(stateUpdatesAfterStart).toBe(0);
    expect(viewBefore!.version).toBeGreaterThan(0);

    // Immediate repeat hits 2500ms cooldown
    const cooldownAck: any = await new Promise((res) =>
      c0.emit("send_emote", { emote: PublicEmoteType.TABLE_SLAM }, res)
    );
    expect(cooldownAck.success).toBe(false);
    expect(cooldownAck.code).toBe(GameErrorCode.INVALID_CALL);
  });

  it("broadcasts public_emote to all 4 seats in 2v2 and rejects malformed payloads", async () => {
    const clients = await Promise.all([
      connectClient(),
      connectClient(),
      connectClient(),
      connectClient()
    ]);

    const createRes: any = await new Promise((res) =>
      clients[0].emit("create_room", { displayName: "Z0", targetScore: 15, mode: "2V2" }, res)
    );
    for (let i = 1; i < 4; i++) {
      await new Promise((res) =>
        clients[i].emit("join_room", { roomId: createRes.code, displayName: `Z${i}` }, res)
      );
    }

    const dealt = Promise.all(
      clients.map((c) => new Promise<void>((res) => c.once("game_state_updated", () => res())))
    );
    for (const c of clients) {
      c.emit("set_ready", { ready: true });
    }
    await dealt;

    const allReceived = Promise.all(
      clients.map(
        (c) =>
          new Promise<PublicEmoteEvent>((res) =>
            c.once("public_emote", (ev: PublicEmoteEvent) => res(ev))
          )
      )
    );

    const ack: any = await new Promise((res) =>
      clients[1].emit("send_emote", { emote: PublicEmoteType.TIP_HAT }, res)
    );
    expect(ack.success).toBe(true);

    const events = await allReceived;
    for (const ev of events) {
      expect(ev.emote).toBe(PublicEmoteType.TIP_HAT);
      expect(ev.senderDisplayName).toBe("Z1");
    }

    const badPayloadAck: any = await new Promise((res) =>
      clients[2].emit("send_emote", { emote: "INVALID_EMOTE_NAME" }, res)
    );
    expect(badPayloadAck.success).toBe(false);
  });
});
