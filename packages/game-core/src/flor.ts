import { calculateFlor } from "./envido.js";
import { GameError, GameErrorCode } from "./errors.js";
import { GameDomainEvent } from "./game-event.js";
import { FlorState, GamePhase, InternalGameState } from "./game-state.js";
export const openingFlor = (): FlorState => ({ status: "DECLARING", stage: "FLOR", checkedPlayerIds: [], declaredPlayerIds: [], callerPlayerId: null, callerTeamId: null, responderTeamId: null, pointsAtStake: 0, pointsAwarded: 0, winnerPlayerId: null, winnerTeamId: null, declaredValues: {} });
export const florPending = (state: InternalGameState): boolean => state.flor?.status === "DECLARING" || state.flor?.status === "PENDING_RESPONSE";
export type FlorOperation = "CALL_FLOR" | "PASS_FLOR" | "CALL_CONTRAFLOR" | "CALL_CONTRAFLOR_AL_RESTO" | "ACCEPT_CALL" | "REJECT_CALL";
export function applyFlor(state: InternalGameState, playerId: string, operation: FlorOperation): {
    state: InternalGameState;
    events: GameDomainEvent[];
} {
    const flor = state.flor;
    const player = state.players.find(p => p.id === playerId);
    if (!state.config.withFlor || !flor || !florPending(state) || state.phase !== GamePhase.PLAYING_HAND || !player)
        throw new GameError(GameErrorCode.INVALID_CALL, "Flor is not available");
    const events: GameDomainEvent[] = [];
    const next = (updated: FlorState, turn = state.currentTurnPlayerId): InternalGameState => ({ ...state, flor: updated, currentTurnPlayerId: turn, pendingCall: updated.status === "DECLARING" || updated.status === "PENDING_RESPONSE" ? { type: "FLOR", call: updated.stage } : null, version: state.version + 1 });
    const award = (updated: FlorState, teamId: string, winnerId: string | null, points: number, declined: boolean) => {
        const teams = state.teams.map(team => team.id === teamId ? { ...team, score: team.score + points } : team);
        const match = teams.find(team => team.score >= state.config.targetScore);
        const resolved = next({ ...updated, status: "RESOLVED", pointsAwarded: points, winnerPlayerId: winnerId, winnerTeamId: teamId }, state.manoPlayerId);
        events.push({ type: "FLOR_RESOLVED", winnerPlayerId: winnerId, winnerTeamId: teamId, points, declined });
        if (match)
            events.push({ type: "MATCH_COMPLETED", winnerTeamId: match.id, finalScore: Object.fromEntries(teams.map(team => [team.id, team.score])) });
        return { state: { ...resolved, teams, phase: match ? GamePhase.MATCH_END : state.phase, currentTurnPlayerId: match ? null : resolved.currentTurnPlayerId, winnerTeamId: match?.id ?? state.winnerTeamId }, events };
    };
    if (flor.status === "DECLARING") {
        if (state.currentTurnPlayerId !== playerId || (operation !== "CALL_FLOR" && operation !== "PASS_FLOR"))
            throw new GameError(GameErrorCode.NOT_YOUR_TURN, "Declare Flor in mano order");
        const value = calculateFlor(state.hands[playerId] ?? []);
        if ((operation === "CALL_FLOR") !== (value !== null))
            throw new GameError(GameErrorCode.INVALID_CALL, "Flor declarations must match the original hand");
        const declared = operation === "CALL_FLOR" ? [...flor.declaredPlayerIds, playerId] : [...flor.declaredPlayerIds];
        const checked = [...flor.checkedPlayerIds, playerId];
        const updated = { ...flor, declaredPlayerIds: declared, checkedPlayerIds: checked, pointsAtStake: 3 * declared.length };
        events.push({ type: "FLOR_DECLARED", playerId, hasFlor: operation === "CALL_FLOR" });
        if (checked.length < state.players.length) {
            const index = state.players.findIndex(p => p.id === playerId);
            return { state: next(updated, state.players[(index + 1) % state.players.length].id), events };
        }
        if (declared.length === 0)
            return { state: next({ ...updated, status: "NONE" }, state.manoPlayerId), events };
        const caller = state.players.find(p => p.id === declared[0])!;
        const opposing = state.players.filter(p => declared.includes(p.id) && p.teamId !== caller.teamId);
        if (opposing.length === 0)
            return award(updated, caller.teamId, caller.id, 3 * declared.length, false);
        return { state: next({ ...updated, status: "PENDING_RESPONSE", callerPlayerId: caller.id, callerTeamId: caller.teamId, responderTeamId: opposing[0].teamId }, state.manoPlayerId), events };
    }
    if (player.teamId !== flor.responderTeamId || !flor.declaredPlayerIds.includes(playerId))
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only a challenged player with declared Flor may respond");
    if (operation === "CALL_CONTRAFLOR" || operation === "CALL_CONTRAFLOR_AL_RESTO") {
        if (flor.stage === "CONTRAFLOR_AL_RESTO" || (operation === "CALL_CONTRAFLOR" && flor.stage !== "FLOR"))
            throw new GameError(GameErrorCode.INVALID_CALL, "Flor cannot be raised further");
        const stage = operation === "CALL_CONTRAFLOR" ? "CONTRAFLOR" : "CONTRAFLOR_AL_RESTO";
        const pointsAtStake = stage === "CONTRAFLOR" ? 6 + 3 * (flor.declaredPlayerIds.length - 2) : state.config.targetScore;
        events.push({ type: "FLOR_CALLED", callerPlayerId: playerId, call: stage, pointsAtStake });
        return { state: next({ ...flor, stage, callerPlayerId: playerId, callerTeamId: player.teamId, responderTeamId: flor.callerTeamId, pointsAtStake }), events };
    }
    if (operation === "REJECT_CALL")
        return award(flor, flor.callerTeamId!, null, 4, true);
    if (operation !== "ACCEPT_CALL")
        throw new GameError(GameErrorCode.INVALID_CALL, "Respond to the pending Flor");
    const values: Record<string, number> = {};
    let highest = -1;
    let winner = state.players[0];
    const manoIndex = state.players.findIndex(p => p.id === state.manoPlayerId);
    for (let index = 0; index < state.players.length; index++) {
        const p = state.players[(manoIndex + index) % state.players.length];
        if (!flor.declaredPlayerIds.includes(p.id))
            continue;
        const value = calculateFlor(state.hands[p.id] ?? [])!;
        values[p.id] = value;
        if (value > highest) {
            highest = value;
            winner = p;
        }
    }
    const points = flor.stage === "CONTRAFLOR_AL_RESTO" ? state.config.targetScore - state.teams.find(t => t.id === winner.teamId)!.score : flor.pointsAtStake;
    return award({ ...flor, declaredValues: values }, winner.teamId, winner.id, points, false);
}
