import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BOT_SKILL_PROFILES, pickRandomBotProfiles, PlayerGameView } from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-068 — Bot Difficulty Tiers, Distinct Skills & Random Matchmaking", () => {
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

  it("defines 4 distinct bot tiers with escalating skills and picks unique random profiles", () => {
    const tiers = BOT_SKILL_PROFILES.map((p) => p.tier);
    expect(tiers).toEqual(["NOVATO", "ASTUTO", "TAIMADO", "LEYENDA"]);

    // Verify escalating bluff & parda mastery across tiers
    for (let i = 1; i < BOT_SKILL_PROFILES.length; i++) {
      expect(BOT_SKILL_PROFILES[i].bluffRate).toBeGreaterThan(BOT_SKILL_PROFILES[i - 1].bluffRate);
      expect(BOT_SKILL_PROFILES[i].pardaMastery).toBeGreaterThan(BOT_SKILL_PROFILES[i - 1].pardaMastery);
    }

    const trio = pickRandomBotProfiles(3, "RANDOM");
    expect(trio).toHaveLength(3);
    expect(new Set(trio.map((p) => p.id)).size).toBe(3);

    const legend = pickRandomBotProfiles(1, "LEYENDA");
    expect(legend[0].tier).toBe("LEYENDA");
    expect(legend[0].displayName).toBe("Don Renzo");
  });

  it("assigns a bot profile with tier label in create_room_with_bot", async () => {
    client = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((res) => client.on("connect", () => res()));

    const states: PlayerGameView[] = [];
    client.on("game_state_updated", (view: PlayerGameView) => states.push(view));

    const res: any = await new Promise((resolve) => {
      client.emit(
        "create_room_with_bot",
        { displayName: "Desafiante", targetScore: 15, mode: "1V1", botTier: "RANDOM" },
        (ack: any) => resolve(ack)
      );
    });

    expect(res.success).toBe(true);
    expect(Array.isArray(res.botProfiles)).toBe(true);
    expect(res.botProfiles).toHaveLength(1);
    expect(["NOVATO", "ASTUTO", "TAIMADO", "LEYENDA"]).toContain(res.botProfiles[0].tier);

    await new Promise<void>((resolve) => {
      const check = () => (states.length > 0 ? resolve() : setTimeout(check, 20));
      check();
    });

    const latest = states[states.length - 1];
    const botPlayer = latest.players.find((p) => p.id.startsWith("bot_"));
    expect(botPlayer).toBeDefined();
    expect(botPlayer!.displayName).toContain(`[${res.botProfiles[0].tierLabel}]`);
  });
});
