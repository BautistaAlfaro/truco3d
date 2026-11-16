/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  // Email tokens appear in query strings. Never share those URLs as a
  // cross-origin referrer or cache an individual confirmation/baja page.
  async headers() {
    return [
      "/confirmar",
      "/baja"
    ].map(source => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "private, no-store, max-age=0" },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }
      ]
    }));
  },
  transpilePackages: ["@liars-truco/shared", "@liars-truco/game-core", "three"],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs']
    };
    return config;
  }
};

export default nextConfig;
