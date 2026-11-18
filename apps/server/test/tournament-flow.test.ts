import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-079 — Online Tournament Lifecycle", () => {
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
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("creates a 4-player tournament, joins 3 more players, advances brackets and crowns champion", async () => {
    client = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((r) => client.on("connect", () => r()));

    const createRes = await new Promise<any>((r) =>
      client.emit(
        "create_tournament",
        { name: "Copa Pulpería", maxPlayers: 4, targetScore: 15, organizerName: "Bauti" },
        r
      )
    );
    expect(createRes.success).toBe(true);
    const tid = createRes.tournament.id as string;
    const p1Id = createRes.participantId as string;

    const j2 = await new Promise<any>((r) =>
      client.emit("join_tournament", { tournamentId: tid, displayName: "Renzo" }, r)
    );
    const j3 = await new Promise<any>((r) =>
      client.emit("join_tournament", { tournamentId: tid, displayName: "Carpincho" }, r)
    );
    const j4 = await new Promise<any>((r) =>
      client.emit("join_tournament", { tournamentId: tid, displayName: "Lechuza" }, r)
    );
    expect(j4.tournament.status).toBe("IN_PROGRESS");

    const listRes = await new Promise<any>((r) => client.emit("list_tournaments", r));
    expect(listRes.success).toBe(true);
    expect(listRes.tournaments.some((t: any) => t.id === tid)).toBe(true);

    const m0 = j4.tournament.rounds[0][0].matchId as string;
    const m1 = j4.tournament.rounds[0][1].matchId as string;

    const r1 = await new Promise<any>((r) =>
      client.emit("report_tournament_match", { tournamentId: tid, matchId: m0, winnerId: p1Id }, r)
    );
    expect(r1.success).toBe(true);

    const r2 = await new Promise<any>((r) =>
      client.emit(
        "report_tournament_match",
        { tournamentId: tid, matchId: m1, winnerId: j2.participantId },
        r
      )
    );
    expect(r2.success).toBe(true);
    const finalMatchId = r2.tournament.rounds[1][0].matchId as string;

    const finalRes = await new Promise<any>((r) =>
      client.emit(
        "report_tournament_match",
        { tournamentId: tid, matchId: finalMatchId, winnerId: p1Id },
        r
      )
    );
    expect(finalRes.success).toBe(true);
    expect(finalRes.tournament.status).toBe("FINISHED");
    expect(finalRes.tournament.championId).toBe(p1Id);
    void j3;
  });
});
