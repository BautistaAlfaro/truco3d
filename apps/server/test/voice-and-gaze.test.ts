import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PlayerLookEvent, VoiceBurstEvent } from "@liars-truco/shared";
import { VoiceBurstGate } from "../src/domain/voice-burst-gate.js";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-128 / LT-168 / LT-213 / LT-228 — Voice Bursts & Free Gaze Replication", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let p1: ClientSocket;
  let p2: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((r) => serverInstance.httpServer.listen(0, () => r()));
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (p1?.connected) p1.disconnect();
    if (p2?.connected) p2.disconnect();
    await new Promise<void>((r) => serverInstance.io.close(() => serverInstance.httpServer.close(() => r())));
  });

  it("enforces deterministic 4.5s burst duration and 6s cooldown in VoiceBurstGate", () => {
    let clock = 10_000;
    const gate = new VoiceBurstGate({ now: () => clock });

    expect(gate.allowChunk("p1", "b1", 1, false).allowed).toBe(true);
    clock += 2000;
    expect(gate.allowChunk("p1", "b1", 2, false).allowed).toBe(true);
    clock += 3000; // 5000ms > 4500ms -> triggers cooldown
    const over = gate.allowChunk("p1", "b1", 3, false);
    expect(over.allowed).toBe(false);

    // Next burst inside 6000ms cooldown rejected
    clock += 2000;
    expect(gate.allowChunk("p1", "b2", 1, false).allowed).toBe(false);

    // After 6000ms cooldown clears
    clock += 4500;
    expect(gate.allowChunk("p1", "b2", 1, true).allowed).toBe(true);
  });

  it("relays clamped continuous free-look yaw/pitch and rate-limited voice_burst to room peers", async () => {
    p1 = ClientIO(serverUrl, { reconnection: false });
    p2 = ClientIO(serverUrl, { reconnection: false });
    await Promise.all([
      new Promise<void>((r) => p1.on("connect", () => r())),
      new Promise<void>((r) => p2.on("connect", () => r()))
    ]);

    const created = await new Promise<any>((r) =>
      p1.emit("create_room", { displayName: "P1", targetScore: 15, mode: "1V1" }, r)
    );
    await new Promise<any>((r) =>
      p2.emit("join_room", { roomId: created.code, displayName: "P2" }, r)
    );

    const lookPromise = new Promise<PlayerLookEvent>((r) =>
      p2.once("player_look_changed", r)
    );
    p1.emit("player_look", { row: 2, col: 0, yaw: -0.62, pitch: 0.31 });
    const look = await lookPromise;
    expect(look.playerId).toBe(created.playerId);
    expect(look.yaw).toBeCloseTo(-0.62, 2);
    expect(look.pitch).toBeCloseTo(0.31, 2);

    // Voice burst relay & cooldown enforcement
    const voicePromise = new Promise<VoiceBurstEvent>((r) =>
      p2.once("voice_burst", r)
    );
    const ack1 = await new Promise<any>((r) =>
      p1.emit(
        "voice_burst_chunk",
        { burstId: "burst-1", seq: 1, rms: 0.72, pitchBand: "LOW", isFinal: true },
        r
      )
    );
    expect(ack1.success).toBe(true);
    const voiceEv = await voicePromise;
    expect(voiceEv.senderPlayerId).toBe(created.playerId);
    expect(voiceEv.senderSeat).toBe(0);
    expect(voiceEv.pitchBand).toBe("LOW");

    // Immediate second burst rejected by cooldown
    const ack2 = await new Promise<any>((r) =>
      p1.emit(
        "voice_burst_chunk",
        { burstId: "burst-2", seq: 1, rms: 0.4, pitchBand: "MID", isFinal: true },
        r
      )
    );
    expect(ack2.success).toBe(false);
  });
});
