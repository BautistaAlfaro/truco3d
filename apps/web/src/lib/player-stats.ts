export interface PlayerStats {
  readonly matchesPlayed: number;
  readonly matchesWon: number;
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly envidos33Count: number;
  readonly updatedAt: number;
}

const STATS_STORAGE_KEY = "liars_truco_player_stats_v1";

export const DEFAULT_PLAYER_STATS: PlayerStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  currentStreak: 0,
  bestStreak: 0,
  envidos33Count: 0,
  updatedAt: 0
};

export function getPlayerStats(): PlayerStats {
  if (typeof window === "undefined") return DEFAULT_PLAYER_STATS;
  try {
    const raw = window.localStorage?.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYER_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      matchesWon: Number(parsed.matchesWon) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      envidos33Count: Number(parsed.envidos33Count) || 0,
      updatedAt: Number(parsed.updatedAt) || 0
    };
  } catch {
    return DEFAULT_PLAYER_STATS;
  }
}

export function applyMatchOutcome(
  current: PlayerStats,
  won: boolean,
  had33Envido = false
): PlayerStats {
  const nextStreak = won ? current.currentStreak + 1 : 0;
  return {
    matchesPlayed: current.matchesPlayed + 1,
    matchesWon: current.matchesWon + (won ? 1 : 0),
    currentStreak: nextStreak,
    bestStreak: Math.max(current.bestStreak, nextStreak),
    envidos33Count: current.envidos33Count + (had33Envido ? 1 : 0),
    updatedAt: Date.now()
  };
}

export function recordMatchOutcome(won: boolean, had33Envido = false): PlayerStats {
  const next = applyMatchOutcome(getPlayerStats(), won, had33Envido);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function resetPlayerStats(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.removeItem(STATS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
