/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  // Baseline response hardening for the public landing, game and learning routes.
  // Intentionally no generic CSP here: Next.js hydration and 3D assets need a
  // tested nonce-/hash-based policy before a CSP can be safely enforced.
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
      ]
    }];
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
