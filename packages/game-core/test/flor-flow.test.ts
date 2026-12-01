import { describe, expect, it } from "vitest";
import { TrucoEngine, createCard, Suit, Player, Team, buildSpectatorView, calculateFlor } from "../src/index.js";
const suits = [Suit.ESPADA, Suit.BASTO, Suit.ORO, Suit.COPA];
function fixture(count: number | number[], withFlor = true, targetScore: 15 | 30 = 30) {
    const players: Player[] = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, displayName: `P${i}`, teamId: i % 2 ? "b" : "a", seat: i, connected: true, ready: true }));
    const teams: Team[] = [{ id: "a", name: "A", score: 0, playerIds: ["p0", "p2"] }, { id: "b", name: "B", score: 0, playerIds: ["p1", "p3"] }];
    const engine = TrucoEngine.createMatch("r", players, teams, { mode: "2V2", targetScore, withFlor });
    const hands = Object.fromEntries(players.map((p, i) => [p.id, (Array.isArray(count) ? count.includes(i) : i < count) ? ([1, 2, 3] as const).map(v => createCard(suits[i], v)) : [createCard(suits[i], 4), createCard(suits[(i + 1) % 4], 5), createCard(suits[(i + 2) % 4], 6)]]));
    engine.startNewRound({ seededHands: hands });
    return engine;
}
function declarations(engine: TrucoEngine, count: number) { for (let step = 0; step < engine.getState().players.length; step++) {
    const id = engine.getState().currentTurnPlayerId!;
    engine.executeCommand({ type: calculateFlor(engine.getState().hands[id]) !== null ? "CALL_FLOR" : "PASS_FLOR", playerId: id, actionId: `d${step}` });
} }
function responder(engine: TrucoEngine) { const state = engine.getState(); return state.players.find(p => p.teamId === state.flor?.responderTeamId && state.flor.declaredPlayerIds.includes(p.id))!.id; }
describe("documented Flor baseline and explicit team adaptation", () => {
    it("keeps disabled default unchanged and cannot claim Flor without it", () => { const engine = fixture(1, false); expect(engine.getState().flor).toBeUndefined(); expect(() => engine.executeCommand({ type: "CALL_FLOR", playerId: "p1", actionId: "a" })).toThrow(); expect(engine.getPlayerView("p1").availableActions.canPlayCard).toBe(true); });
    it("requires truthful private-owner declarations in mano order and no card/envido/truco shortcut", () => { const engine = fixture(1); expect(engine.getPlayerView("p1").availableActions.canPassFlor).toBe(true); expect(() => engine.executeCommand({ type: "CALL_FLOR", playerId: "p1", actionId: "lie" })).toThrow(); expect(() => engine.callEnvido("p1", "ENVIDO")).toThrow(); expect(() => engine.playCard("p1", engine.getState().hands.p1[0].id)).toThrow(); expect(() => engine.callTruco("p1", "TRUCO")).toThrow(); expect(() => engine.executeCommand({ type: "PASS_FLOR", playerId: "p0", actionId: "wrong" })).toThrow(); });
    for (const count of [0, 1, 2, 3, 4])
        it(`resolves ${count} eligible participants with disclosed-only totals and mano ties`, () => { const engine = fixture(count); declarations(engine, count); if (count === 0) {
            expect(engine.getState().pendingCall).toBeNull();
            expect(engine.getState().currentTurnPlayerId).toBe("p1");
            // With the current 2v2 pie policy, passing Flor restores Envido only for an eligible turn.
            expect(engine.getPlayerView("p1").availableActions.canCallEnvido).toBe(false);
            engine.playCard("p1", engine.getState().hands.p1[0].id);
            expect(engine.getPlayerView("p2").availableActions.canCallEnvido).toBe(false);
            engine.playCard("p2", engine.getState().hands.p2[0].id);
            expect(engine.getPlayerView("p3").availableActions.canCallEnvido).toBe(true);
            engine.callEnvido("p3", "ENVIDO");
            expect(engine.getState().pendingCall?.type).toBe("ENVIDO");
            return;
        }
        else if (count === 1) {
            expect(engine.getState().teams[0].score).toBe(3);
        }
        else {
            expect(engine.getState().flor?.pointsAtStake).toBe(3 * count);
            engine.acceptCall(responder(engine));
            expect(engine.getState().teams[1].score).toBe(3 * count);
            expect(engine.getState().flor?.winnerPlayerId).toBe("p1");
        } expect(engine.getState().currentTurnPlayerId).toBe("p1"); });
    it("awards both unopposed teammate flowers and rejects noneligible/wrong-team answers", () => { const engine = fixture([0, 2]); declarations(engine, 2); expect(engine.getState().teams[0].score).toBe(6); expect(engine.getPlayerView("p1").availableActions.canCallEnvido).toBe(false); expect(() => engine.callEnvido("p1", "ENVIDO")).toThrow(); const contested = fixture(2); declarations(contested, 2); expect(() => contested.acceptCall("p2")).toThrow(); expect(() => contested.acceptCall("p1")).toThrow(); });
    it("compares real values in 1v1 and resets declarations for the next hand", () => {
        const template = fixture(0);
        const players = template.getState().players.slice(0, 2);
        const teams = template.getState().teams.map(team => ({ ...team, playerIds: team.playerIds.filter(id => players.some(p => p.id === id)) }));
        const engine = TrucoEngine.createMatch("duel", players, teams, { mode: "1V1", targetScore: 15, withFlor: true });
        engine.startNewRound({ seededHands: { p0: [5, 6, 7].map(v => createCard(Suit.ESPADA, v as 5 | 6 | 7)), p1: [1, 2, 3].map(v => createCard(Suit.BASTO, v as 1 | 2 | 3)) } });
        declarations(engine, 2);
        engine.acceptCall(responder(engine));
        expect(engine.getState().teams[0].score).toBe(6);
        expect(engine.getState().flor?.declaredValues).toEqual({ p1: 26, p0: 38 });
        engine.startNewRound();
        expect(engine.getState().flor?.checkedPlayerIds).toEqual([]);
    });
    it("contraflor has the same house base stake, decline4 fixed and alresto wins configured chico", () => { const engine = fixture(3); declarations(engine, 3); engine.executeCommand({ type: "CALL_CONTRAFLOR", playerId: responder(engine), actionId: "counter" }); expect(engine.getState().flor?.pointsAtStake).toBe(9); engine.rejectCall(responder(engine)); expect(engine.getState().teams.reduce((s, t) => s + t.score, 0)).toBe(4); const rest = fixture(2, true, 15); declarations(rest, 2); rest.executeCommand({ type: "CALL_CONTRAFLOR_AL_RESTO", playerId: responder(rest), actionId: "rest" }); rest.acceptCall(responder(rest)); expect(rest.getState().phase).toBe("MATCH_END"); expect(rest.getState().teams[1].score).toBe(15); });
    for (const targetScore of [15, 30] as const) {
        for (const kind of ["ordinary", "resto"] as const) {
            it(`clears the terminal turn and every action after ${kind} Flor wins at ${targetScore}`, () => {
                const engine = fixture(kind === "ordinary" ? 1 : 2, true, targetScore);
                if (kind === "ordinary") {
                    Object.assign(engine.getState(), { teams: engine.getState().teams.map(team => team.id === "a" ? { ...team, score: targetScore - 3 } : team) });
                }
                declarations(engine, kind === "ordinary" ? 1 : 2);
                if (kind === "resto") {
                    engine.executeCommand({ type: "CALL_CONTRAFLOR_AL_RESTO", playerId: responder(engine), actionId: "terminal-resto" });
                    engine.acceptCall(responder(engine));
                }
                const state = engine.getState();
                expect(state.phase).toBe("MATCH_END");
                expect(state.currentTurnPlayerId).toBeNull();
                expect(state.pendingCall).toBeNull();
                expect(state.winnerTeamId).not.toBeNull();
                for (const player of state.players) {
                    const actions = engine.getPlayerView(player.id).availableActions;
                    expect(Object.values(actions).every(value => Array.isArray(value) ? value.length === 0 : value === false)).toBe(true);
                }
                const spectator = buildSpectatorView(state);
                expect(spectator.currentTurnPlayerId).toBeNull();
                expect(Object.values(spectator.availableActions).every(value => Array.isArray(value) ? value.length === 0 : value === false)).toBe(true);
            });
        }
    }
    it("publishes only declarations before showdown, never eligible IDs/values/hands/deck to outsiders", () => { const engine = fixture(4); const view = buildSpectatorView(engine.getState()); expect(view.flor?.declaredPlayerIds).toEqual([]); expect(view.flor?.declaredValues).toEqual({}); expect(view).not.toHaveProperty("hands"); expect(view).not.toHaveProperty("deck"); expect(view.availableActions.canCallFlor).toBe(false); declarations(engine, 4); expect(buildSpectatorView(engine.getState()).flor?.declaredValues).toEqual({}); });
});
