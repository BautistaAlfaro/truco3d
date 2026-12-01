// Presentation-only resting layout; flight origins and authoritative card order stay unchanged.
export function playedCardRestX(sector: number, baseX: number, aspect: number): number {
  if (aspect >= 0.85) return baseX;
  return sector === 1 ? 0.13 : sector === 3 ? -0.13 : baseX;
}
