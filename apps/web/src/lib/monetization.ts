export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";

export const ALLOW_REAL_MONEY_WAGERING = false as const;

export type AdPlacement = "INTER_MATCH_INTERSTITIAL" | "LOBBY_BANNER";

export interface CosmeticItem {
  readonly id: string;
  readonly category: "CARD_BACK" | "TABLE_FELT" | "HAT_RIBBON";
  readonly name: string;
  readonly competitiveAdvantage: false;
}

export interface VipEntitlement {
  readonly badgeId: string;
  readonly extraEmotes: boolean;
  readonly competitiveAdvantage: false;
}

export function canShowAdPlacement(
  placement: AdPlacement,
  isInActiveHand: boolean
): boolean {
  if (!ADS_ENABLED || isInActiveHand) return false;
  return placement === "INTER_MATCH_INTERSTITIAL" || placement === "LOBBY_BANNER";
}
