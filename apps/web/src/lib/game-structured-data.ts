/**
 * Structured data describes features that exist or are planned; no fake
 * ratings, reviews, download links, offers or published release date.
 */
export function videoGameStructuredData(siteOrigin?: string) {
  let url: string | undefined;
  if (siteOrigin) {
    try {
      const parsed = new URL(siteOrigin);
      if (parsed.protocol === "https:" && parsed.pathname === "/" &&
        !parsed.search && !parsed.hash && !parsed.username && !parsed.password) {
        url = parsed.origin;
      }
    } catch { /* Unconfigured preview origin: omit URL rather than lie. */ }
  }
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: "Liar's Truco",
    description: "Truco argentino online multijugador en una pulpería 3D.",
    inLanguage: "es-AR",
    genre: ["Card game", "Strategy game"],
    playMode: "MultiPlayer",
    numberOfPlayers: "2-4",
    gamePlatform: "Web browser",
    applicationCategory: "Game",
    ...(url ? { url } : {}),
    publisher: { "@type": "Organization", name: "Liar's Truco" }
  };
}
