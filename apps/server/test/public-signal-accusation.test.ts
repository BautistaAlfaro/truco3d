import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SignalAccusationEvent, SignalGestureEvent, SignalType } from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-216 — Fast Public Signals (0.45s), Bluff Signals & Te Vi la Seña Accusation", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let sockets: ClientSocket[] = [];

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((r) => serverInstance.httpServer.listen(0, () => r()));
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    sockets.forEach((s) => s.connected && s.disconnect());
    await new Promise<void>((r) => serverInstance.io.close(() => serverInstance.httpServer.close(() => r())));
  });

  it("supports 450ms fast public gestures, silent bluff signals without leaking truth, and opponent accusations", async () => {
    const p = Array.from({ length: 4 }, () => ClientIO(serverUrl, { reconnection: false }));
    sockets = p;
    await Promise.all(p.map((s) => new Promise<void>((r) => s.on("connect", () => r()))));

    const cRes = await new Promise<any>((r) =>
      p[0].emit("create_room", { displayName: "A1", targetScore: 15, mode: "2V2" }, r)
    );
    const sessions = [cRes];
    for (let i = 1; i < 4; i++) {
      const j = await new Promise<any>((r) =>
        p[i].emit("join_room", { roomId: cRes.code, displayName: `P${i}` }, r)
      );
      sessions.push(j);
    }
    for (const s of p) {
      await new Promise<any>((r) => s.emit("set_ready", { ready: true }, r));
    }

    let partnerSignals = 0;
    p[2].on("teammate_signal", () => {
      partnerSignals += 1;
    });

    const gesturePromise = new Promise<SignalGestureEvent>((r) =>
      p[1].once("signal_gesture", r)
    );

    // Player 0 sends a 0.45s bluff kiss signal (seat 0 & 2 are team_a; seat 1 & 3 are team_b)
    const sigAck = await new Promise<any>((r) =>
      p[0].emit(
        "send_signal",
        { signal: SignalType.KISS, isBluff: true, fastPublic: true },
        r
      )
    );
    expect(sigAck.success).toBe(true);
    const gesture = await gesturePromise;
    expect(gesture.durationMs).toBe(450);
    expect((gesture as any).isBluff).toBeUndefined();
    expect(partnerSignals).toBe(0); // Bluff does NOT send real tactical packet to partner

    // Rival P1 catches P0's signal within the 2200ms accusation window
    const accPromise = new Promise<SignalAccusationEvent>((r) =>
      p[0].once("signal_accusation", r)
    );
    const accRes = await new Promise<any>((r) =>
      p[1].emit(
        "accuse_signal",
        { suspectPlayerId: sessions[0].playerId, actionId: "acc-1" },
        r
      )
    );
    expect(accRes.success).toBe(true);
    expect(accRes.accusation.caught).toBe(true);
    expect(accRes.accusation.signalType).toBe(SignalType.KISS);
    const accBroadcast = await accPromise;
    expect(accBroadcast.caught).toBe(true);

    // Accusing own teammate is rejected
    const badTeamRes = await new Promise<any>((r) =>
      p[3].emit(
        "accuse_signal",
        { suspectPlayerId: sessions[1].playerId, actionId: "acc-bad" },
        r
      )
    );
    expect(badTeamRes.success).toBe(false);
  });
});
