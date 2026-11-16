import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  GameActionResponse,
  GameErrorCode,
  PlayerGameView,
  SignalType
} from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("Security, 2v2 Signal Privacy & Reconnection (LT-007 & LT-008)", () => {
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

  it("LT-007: isolates 2v2 private signals strictly to the teammate socket and enforces cooldown", async () => {
    const c0 = await connectClient();
    const c1 = await connectClient();
    const c2 = await connectClient();
    const c3 = await connectClient();

    const createRes: any = await new Promise((resolve) => {
      c0.emit("create_room", { displayName: "Zorro0", targetScore: 15, mode: "2V2" }, resolve);
    });
    expect(createRes.success).toBe(true);
    const roomCode = createRes.code;

    const joins = await Promise.all([
      new Promise<any>((res) => c1.emit("join_room", { roomId: roomCode, displayName: "Zorro1" }, res)),
      new Promise<any>((res) => c2.emit("join_room", { roomId: roomCode, displayName: "Zorro2" }, res)),
      new Promise<any>((res) => c3.emit("join_room", { roomId: roomCode, displayName: "Zorro3" }, res))
    ]);
    expect(joins.every((j) => j.success)).toBe(true);

    // Seat 0 & Seat 2 are team_a; Seat 1 & Seat 3 are team_b
    expect(createRes.teamId).toBe("team_a");
    expect(joins[0].teamId).toBe("team_b");
    expect(joins[1].teamId).toBe("team_a");
    expect(joins[2].teamId).toBe("team_b");

    const started = Promise.all([
      new Promise<void>((res) => c0.once("game_state_updated", () => res())),
      new Promise<void>((res) => c2.once("game_state_updated", () => res()))
    ]);

    c0.emit("set_ready", { ready: true });
    c1.emit("set_ready", { ready: true });
    c2.emit("set_ready", { ready: true });
    c3.emit("set_ready", { ready: true });
    await started;

    const teammateSignals: any[] = [];
    const opponentSignals: any[] = [];
    c2.on("teammate_signal", (ev) => teammateSignals.push(ev));
    c1.on("teammate_signal", (ev) => opponentSignals.push(ev));
    c3.on("teammate_signal", (ev) => opponentSignals.push(ev));

    const sigAck1: any = await new Promise((res) => {
      c0.emit("send_signal", { signal: SignalType.WINK }, res);
    });
    expect(sigAck1.success).toBe(true);

    await new Promise((r) => setTimeout(r, 80));

    expect(teammateSignals).toHaveLength(1);
    expect(teammateSignals[0].signal).toBe(SignalType.WINK);
    expect(teammateSignals[0].senderPlayerId).toBe(createRes.playerId);
    expect(opponentSignals).toHaveLength(0);

    // Immediate repeat must hit 3000ms cooldown
    const sigAckCooldown: any = await new Promise((res) => {
      c0.emit("send_signal", { signal: SignalType.EYEBROWS }, res);
    });
    expect(sigAckCooldown.success).toBe(false);
    expect(sigAckCooldown.code).toBe(GameErrorCode.INVALID_SIGNAL);
  });

  it("LT-008: recovers hand/seat via sessionToken on reconnect, rejects out-of-turn and duplicate actionId", async () => {
    const clientA = await connectClient();
    const clientB = await connectClient();

    const createRes: any = await new Promise((resolve) => {
      clientA.emit("create_room", { displayName: "RenzoA", targetScore: 15, mode: "1V1" }, resolve);
    });
    expect(createRes.success).toBe(true);

    const joinRes: any = await new Promise((resolve) => {
      clientB.emit("join_room", { roomId: createRes.code, displayName: "RenzoB" }, resolve);
    });
    expect(joinRes.success).toBe(true);

    let viewA: PlayerGameView | null = null;
    let viewB: PlayerGameView | null = null;
    const dealt = Promise.all([
      new Promise<void>((res) => clientA.once("game_state_updated", (v: PlayerGameView) => { viewA = v; res(); })),
      new Promise<void>((res) => clientB.once("game_state_updated", (v: PlayerGameView) => { viewB = v; res(); }))
    ]);

    clientA.emit("set_ready", { ready: true });
    clientB.emit("set_ready", { ready: true });
    await dealt;

    const originalHandIds = viewA!.myHand.map((c) => c.id);

    // Reject 1V1 signals
    const signal1v1Res: any = await new Promise((res) => {
      clientA.emit("send_signal", { signal: SignalType.WINK }, res);
    });
    expect(signal1v1Res.success).toBe(false);

    // Out-of-turn play rejection
    const offTurnSocket = viewA!.currentTurnPlayerId === createRes.playerId ? clientB : clientA;
    const offTurnView = viewA!.currentTurnPlayerId === createRes.playerId ? viewB! : viewA!;
    const outOfTurnAck: GameActionResponse = await new Promise((res) => {
      offTurnSocket.emit("play_card", { cardId: offTurnView.myHand[0].id, actionId: "act_wrong_turn" }, res);
    });
    expect(outOfTurnAck.success).toBe(false);
    if (!outOfTurnAck.success) {
      expect(outOfTurnAck.code).toBe(GameErrorCode.NOT_YOUR_TURN);
    }

    // Disconnect clientA -> clientB sees connected=false broadcast
    const disconnectNotice = new Promise<PlayerGameView>((res) => {
      clientB.once("game_state_updated", (v: PlayerGameView) => res(v));
    });
    clientA.disconnect();
    const viewAfterDc = await disconnectNotice;
    const playerAInB = viewAfterDc.players.find((p) => p.id === createRes.playerId)!;
    expect(playerAInB.connected).toBe(false);

    // Reconnect clientA with sessionToken
    const clientAReconnect = await connectClient();
    let recoveredView: PlayerGameView | null = null;
    const stateOnReconnect = new Promise<void>((res) => {
      clientAReconnect.once("game_state_updated", (v: PlayerGameView) => {
        recoveredView = v;
        res();
      });
    });

    const reconnectRes: any = await new Promise((res) => {
      clientAReconnect.emit(
        "join_room",
        { roomId: createRes.code, displayName: "RenzoA", sessionToken: createRes.sessionToken },
        res
      );
    });
    expect(reconnectRes.success).toBe(true);
    expect(reconnectRes.playerId).toBe(createRes.playerId);

    await stateOnReconnect;
    expect(recoveredView).not.toBeNull();
    expect(recoveredView!.myHand.map((c) => c.id)).toEqual(originalHandIds);

    // Verify duplicate actionId rejection with reconnected socket
    const turnSocket = recoveredView!.currentTurnPlayerId === createRes.playerId ? clientAReconnect : clientB;
    const turnView = recoveredView!.currentTurnPlayerId === createRes.playerId ? recoveredView! : viewAfterDc;
    const dupId = "act_idempotent_reconnect";

    const okAck: GameActionResponse = await new Promise((res) => {
      turnSocket.emit("play_card", { cardId: turnView.myHand[0].id, actionId: dupId }, res);
    });
    expect(okAck.success).toBe(true);

    const dupAck: GameActionResponse = await new Promise((res) => {
      turnSocket.emit("play_card", { cardId: turnView.myHand[0].id, actionId: dupId }, res);
    });
    expect(dupAck.success).toBe(false);
    if (!dupAck.success) {
      expect(dupAck.code).toBe(GameErrorCode.ACTION_ALREADY_PROCESSED);
    }
  });
});
