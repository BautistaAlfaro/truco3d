const PRODUCTION_ORIGIN = "https://truco3d.vercel.app";
const DEVELOPMENT_ORIGIN = "http://localhost:3000";

export function resolveSiteOrigin(
  configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL,
  environment = process.env.NODE_ENV,
  vercelEnvironment = process.env.VERCEL_ENV,
  vercelUrl = process.env.VERCEL_URL
): string {
  const value = configuredOrigin?.trim();
  if (!value) {
    if (vercelEnvironment === "preview") {
      const deploymentHost = vercelUrl?.trim();
      if (!deploymentHost) {
        throw new Error("VERCEL_URL is required for an unconfigured Vercel preview origin");
      }
      return parseOrigin(`https://${deploymentHost}`, "VERCEL_URL");
    }
    return environment === "production" ? PRODUCTION_ORIGIN : DEVELOPMENT_ORIGIN;
  }

  return parseOrigin(value, "NEXT_PUBLIC_SITE_URL");
}

function parseOrigin(value: string, setting: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${setting} must be an absolute HTTP(S) origin`);
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${setting} must be an absolute HTTP(S) origin`);
  }

  return url.origin;
}
