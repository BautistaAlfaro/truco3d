export interface ResumeSession {
  roomId: string;
  displayName: string;
  sessionToken: string;
  expectedPlayerId: string;
}

/** A transport reconnection is not a game-room reconnection. */
export function buildResumeSession(state: {
  roomId: string | null; sessionToken: string | null;
  playerId: string | null; displayName: string;
}): ResumeSession | null {
  if (!state.roomId || !state.sessionToken || !state.playerId || !state.displayName.trim()) return null;
  return {
    roomId:state.roomId,
    sessionToken:state.sessionToken,
    expectedPlayerId:state.playerId,
    displayName:state.displayName
  };
}
