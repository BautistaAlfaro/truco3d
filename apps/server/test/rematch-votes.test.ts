import { describe, expect, it } from "vitest";
import { GameRoom } from "../src/domain/game-room.js";

function finished(mode: "1V1" | "2V2" = "1V1") {
  const room = new GameRoom("rematch", "ABCDEF", { mode, targetScore: 15 });
  for (let i = 0; i < room.getMaxPlayers(); i++) room.addPlayer(`p${i}`, `Player ${i}`, `s${i}`, `token${i}`);
  room.startGame();
  room.status = "FINISHED";
  return room;
}
let voteId = 0;
describe("LT-098 unanimous rematch", () => {
  it("waits for both humans, deduplicates votes and alternates opening mano without changing teams", () => {
    const room = finished();
    const mano = room.engine!.getState().manoPlayerId;
    const players = room.players.map(p => ({ id: p.id, seat: p.seat, teamId: p.teamId }));
    expect(room.voteRematch("p0", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).started).toBe(false);
    expect(room.voteRematch("p0", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).snapshot.readyPlayerIds).toEqual(["p0"]);
    expect(room.status).toBe("FINISHED");
    expect(room.voteRematch("p1", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).started).toBe(true);
    expect(room.engine!.getState().manoPlayerId).not.toBe(mano);
    expect(room.players.map(p => ({ id: p.id, seat: p.seat, teamId: p.teamId }))).toEqual(players);
    expect(room.engine!.getState().teams.every(t => t.score === 0)).toBe(true);
    expect(room.getRematchVote().readyPlayerIds).toEqual([]);
    expect(() => room.voteRematch("p0", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration })).toThrow();
  });
  it("requires all four humans, rejects outsiders and resets votes on disconnect", () => {
    const room = finished("2V2");
    expect(() => room.voteRematch("spectator", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration })).toThrow();
    for (const id of ["p0", "p1", "p2"]) expect(room.voteRematch(id, { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).started).toBe(false);
    room.disconnectPlayer("s0");
    expect(room.getRematchVote().readyPlayerIds).toEqual([]);
    room.reconnectPlayer("token0", "new");
    for (const id of ["p0", "p1", "p2"]) room.voteRematch(id, { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration });
    expect(room.voteRematch("p3", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).started).toBe(true);
  });
  it("replays successful requests after restart and a later finish, and rejects stale new requests", () => {
    const room = finished();
    const payload = { actionId: "last-vote", matchGeneration: 0 };
    room.voteRematch("p0", { actionId: "first-vote", matchGeneration: 0 });
    const original = room.voteRematch("p1", payload);
    const version = room.engine!.getState().version;
    expect(original.started).toBe(true);
    expect(room.voteRematch("p1", payload)).toMatchObject({ ...original, replayed: true });
    expect(room.engine!.getState().version).toBe(version);
    room.status = "FINISHED";
    expect(room.voteRematch("p1", payload)).toMatchObject({ ...original, replayed: true });
    expect(room.getRematchVote().readyPlayerIds).toEqual([]);
    expect(() => room.voteRematch("p1", { actionId: "stale-new", matchGeneration: 0 })).toThrow();
    expect(() => room.voteRematch("p1", { actionId: "last-vote", matchGeneration: 1 })).toThrow();
  });

  it("automatically counts bots as ready", () => {
    const room = new GameRoom("bot", "ABCDEF", { mode: "1V1", targetScore: 15 });
    room.addPlayer("human", "Human", "socket", "token");
    room.addBotPlayer();
    room.startGame(); room.status = "FINISHED";
    expect(room.getRematchVote().readyPlayerIds).toHaveLength(1);
    expect(room.voteRematch("human", { actionId: `vote-${++voteId}`, matchGeneration: room.getRematchVote().matchGeneration }).started).toBe(true);
  });
});
