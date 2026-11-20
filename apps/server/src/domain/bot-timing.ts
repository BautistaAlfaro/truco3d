import type { BotSkillTier } from "@liars-truco/shared";

export function getBotThinkDelay(tier: BotSkillTier, context: "PLAY" | "RESPONSE", tenseBluff: boolean, obvious: boolean, rng: () => number): number {
  const sample = () => { const value = rng(); return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5; };
  if (tier === "NOVATO" || tier === "ASTUTO") return context === "RESPONSE" ? 1000 + sample() * 600 : 1100 + sample() * 700;
  const curve = (sample() + sample()) / 2;
  return Math.round(tenseBluff ? 1500 + curve * 1100 : obvious ? 400 + curve * 450 : 850 + curve * 650);
}
