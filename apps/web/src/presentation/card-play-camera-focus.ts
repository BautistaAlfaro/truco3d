export const CARD_PLAY_FOCUS_DURATION_MS = 850;

export interface CardPlayFocusTarget {
  x: number;
  y: number;
  z: number;
}

export interface CardPlayFocus {
  target: CardPlayFocusTarget;
  startedAt: number;
}

interface SeatedPlayer {
  id: string;
  seat: number;
  teamId: string;
}

/** Match the visible seat layout without moving the player's camera or hand. */
export const resolveCardPlayFocus = (
  players: readonly SeatedPlayer[],
  localPlayerId: string | null,
  playedPlayerId: string,
  pov: 1 | 2 | 3,
  reduceEffects: boolean
): CardPlayFocusTarget | null => {
  if (reduceEffects || pov === 3 || !localPlayerId || playedPlayerId === localPlayerId) return null;

  const local = players.find((player) => player.id === localPlayerId);
  const played = players.find((player) => player.id === playedPlayerId);
  if (!local || !played) return null;

  const relativeSeat = (played.seat - local.seat + 4) % 4;
  if (players.length <= 2 || played.teamId === local.teamId || relativeSeat === 2) {
    return { x: 0, y: 0.13, z: -0.67 };
  }

  if (relativeSeat === 1) return { x: -0.25, y: 0.1, z: -0.37 };
  if (relativeSeat === 3) return { x: 0.25, y: 0.1, z: -0.37 };
  return null;
};

/** Every card event replaces or cancels the previous glance, including a local play. */
export const nextCardPlayFocus = (
  players: readonly SeatedPlayer[],
  localPlayerId: string | null,
  playedPlayerId: string,
  isLocalPlayer: boolean,
  pov: 1 | 2 | 3,
  reduceEffects: boolean,
  startedAt: number
): CardPlayFocus | null => {
  if (isLocalPlayer) return null;
  const target = resolveCardPlayFocus(players, localPlayerId, playedPlayerId, pov, reduceEffects);
  return target ? { target, startedAt } : null;
};

/** A short rise-and-fall keeps the table visible before and after the gesture. */
export const cardPlayFocusStrength = (elapsedMs: number): number => {
  if (elapsedMs <= 0 || elapsedMs >= CARD_PLAY_FOCUS_DURATION_MS) return 0;
  return Math.sin((elapsedMs / CARD_PLAY_FOCUS_DURATION_MS) * Math.PI) * 0.55;
};
