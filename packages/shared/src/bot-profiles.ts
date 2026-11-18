export type BotSkillTier = "NOVATO" | "ASTUTO" | "TAIMADO" | "LEYENDA";

export interface BotSkillProfile {
  readonly id: string;
  readonly displayName: string;
  readonly tier: BotSkillTier;
  readonly tierLabel: string;
  readonly tagline: string;
  /** Probability of bluffing Truco/Envido with weak/medium hands (0..1). */
  readonly bluffRate: number;
  /** Minimum Envido points to reliably accept an Envido challenge. */
  readonly envidoAcceptThreshold: number;
  /** Aggression when holding strong Truco cards or escalating to Retruco (0..1). */
  readonly trucoAggression: number;
  /** Ability to manage first/second trick pardas and save the highest card (0..1). */
  readonly pardaMastery: number;
}

export const BOT_SKILL_PROFILES: readonly BotSkillProfile[] = [
  {
    id: "bot_novato_paisano",
    displayName: "El Paisano",
    tier: "NOVATO",
    tierLabel: "Novato",
    tagline: "Juega derecho y casi nunca farolea",
    bluffRate: 0.08,
    envidoAcceptThreshold: 24,
    trucoAggression: 0.22,
    pardaMastery: 0.25
  },
  {
    id: "bot_astuto_carpincho",
    displayName: "El Carpincho",
    tier: "ASTUTO",
    tierLabel: "Astuto",
    tagline: "Calcula el tanto y cuida las pardas",
    bluffRate: 0.18,
    envidoAcceptThreshold: 26,
    trucoAggression: 0.42,
    pardaMastery: 0.65
  },
  {
    id: "bot_taimado_lechuza",
    displayName: "La Lechuza",
    tier: "TAIMADO",
    tierLabel: "Taimado",
    tagline: "Lee tus gestos y aprieta con Retruco",
    bluffRate: 0.34,
    envidoAcceptThreshold: 27,
    trucoAggression: 0.62,
    pardaMastery: 0.82
  },
  {
    id: "bot_leyenda_renzo",
    displayName: "Don Renzo",
    tier: "LEYENDA",
    tierLabel: "Leyenda",
    tagline: "Miente sin pestañear y no perdona errores",
    bluffRate: 0.42,
    envidoAcceptThreshold: 28,
    trucoAggression: 0.72,
    pardaMastery: 0.95
  }
];

export function pickRandomBotProfiles(
  count: number,
  preferredTier: BotSkillTier | "RANDOM" = "RANDOM",
  rng: () => number = Math.random
): BotSkillProfile[] {
  const pool =
    preferredTier !== "RANDOM"
      ? BOT_SKILL_PROFILES.filter((p) => p.tier === preferredTier)
      : [...BOT_SKILL_PROFILES];

  const source = pool.length > 0 ? [...pool] : [...BOT_SKILL_PROFILES];
  const result: BotSkillProfile[] = [];
  const remaining = [...BOT_SKILL_PROFILES];

  // Pick primary opponent from preferred/random pool
  const primaryIdx = Math.floor(rng() * source.length) % source.length;
  const primary = source[primaryIdx];
  result.push(primary);

  const remIdx = remaining.findIndex((p) => p.id === primary.id);
  if (remIdx >= 0) remaining.splice(remIdx, 1);

  while (result.length < count && remaining.length > 0) {
    const idx = Math.floor(rng() * remaining.length) % remaining.length;
    result.push(remaining.splice(idx, 1)[0]);
  }

  return result;
}
