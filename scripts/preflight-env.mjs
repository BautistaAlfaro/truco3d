#!/usr/bin/env node
/**
 * Read-only preflight for Vercel and Render/Railway environment variables.
 * Never prints variable values or contents of secrets.
 */
import { pathToFileURL } from "node:url";

function validOrigin(value, requireHttps = true) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (!requireHttps || parsed.protocol === "https:") &&
      ["https:","http:"].includes(parsed.protocol) &&
      !parsed.username && !parsed.password && parsed.pathname === "/" &&
      !parsed.search && !parsed.hash && Boolean(parsed.hostname);
  } catch { return false; }
}

function has(env, name) { return typeof env[name] === "string" && env[name].trim().length > 0; }

export function inspectReleaseEnv(env, target = "frontend") {
  if (!["frontend","backend","combined"].includes(target)) throw new Error("Invalid target");
  const errors = [], warnings = [];
  const addError = (key, hint) => errors.push({ key, hint });
  const addWarning = (key, hint) => warnings.push({ key, hint });

  // Client bundle variables must never carry backend credentials.
  for (const name of Object.keys(env)) {
    if (name.startsWith("NEXT_PUBLIC_") &&
      /SECRET|PASSWORD|PRIVATE|SERVICE_ROLE|RESEND_API_KEY|ACCESS_TOKEN/i.test(name)) {
      addError(name,"A private credential must never be exposed as NEXT_PUBLIC_.");
    }
  }

  if (target === "frontend" || target === "combined") {
    if (!validOrigin(env.NEXT_PUBLIC_SITE_URL)) {
      addError("NEXT_PUBLIC_SITE_URL","Set the public HTTPS origin assigned by Vercel, without a path or trailing query.");
    }
    if (!validOrigin(env.NEXT_PUBLIC_GAME_SERVER_URL)) {
      addError("NEXT_PUBLIC_GAME_SERVER_URL","Set the public HTTPS backend origin assigned by Render/Railway.");
    }
    if (env.NEXT_PUBLIC_WAITLIST_ENABLED === "true") {
      for (const key of [
        "NEXT_PUBLIC_TURNSTILE_SITE_KEY","TURNSTILE_SECRET_KEY",
        "WAITLIST_RESEND_API_KEY","WAITLIST_FROM_EMAIL",
        "WAITLIST_SUPABASE_URL","WAITLIST_SUPABASE_SERVICE_ROLE_KEY",
        "WAITLIST_SIGNING_SECRET","NEXT_PUBLIC_CONTACT_EMAIL"
      ]) {
        if (!has(env,key)) addError(key,"Required when waitlist is enabled; disable waitlist until ready.");
      }
      if (has(env,"WAITLIST_SIGNING_SECRET") && env.WAITLIST_SIGNING_SECRET.length < 32) {
        addError("WAITLIST_SIGNING_SECRET","Signing secret must have at least 32 characters.");
      }
      if (has(env,"WAITLIST_SUPABASE_URL") && !validOrigin(env.WAITLIST_SUPABASE_URL)) {
        addError("WAITLIST_SUPABASE_URL","Supabase project URL must be an HTTPS origin.");
      }
    } else {
      addWarning("NEXT_PUBLIC_WAITLIST_ENABLED","Waitlist is disabled; no email registrations are being collected.");
    }
    if (env.NEXT_PUBLIC_LIARS_TRUCO_LIVE === "true") {
      addWarning("NEXT_PUBLIC_LIARS_TRUCO_LIVE","Live gate is ON; confirm actual external-device multiplayer QA.");
    }
    if (env.NEXT_PUBLIC_ADS_ENABLED === "true") {
      addWarning("NEXT_PUBLIC_ADS_ENABLED","Ads are enabled; review asset licenses and hosting commercial-use terms.");
    }
  }

  if (target === "backend" || target === "combined") {
    if (!has(env,"CLIENT_ORIGIN")) {
      addError("CLIENT_ORIGIN","Set the exact public HTTPS Vercel origin.");
    } else {
      const origins = env.CLIENT_ORIGIN.split(",").map(v=>v.trim());
      if (origins.some(v => !validOrigin(v))) {
        addError("CLIENT_ORIGIN","All allowed origins must be explicit HTTPS URLs without wildcards/paths.");
      }
      if (target === "combined" && validOrigin(env.NEXT_PUBLIC_SITE_URL) &&
          !origins.some(origin => new URL(origin).origin === new URL(env.NEXT_PUBLIC_SITE_URL).origin)) {
        addError("CLIENT_ORIGIN","Must include NEXT_PUBLIC_SITE_URL (the deployed frontend origin).");
      }
    }
    if (env.NODE_ENV !== "production") {
      addWarning("NODE_ENV","Expected production on deployed Node.js server.");
    }
    if (has(env,"MAX_ACTIVE_ROOMS")) {
      const num = Number(env.MAX_ACTIVE_ROOMS);
      if (!Number.isSafeInteger(num) || num < 1 || num > 100000) {
        addError("MAX_ACTIVE_ROOMS","Must be a positive integer (maximum 100000).");
      }
    }
  }

  return { ok: errors.length === 0, target, errors, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  try {
    const index = args.indexOf("--target");
    const target = index >= 0 ? args[index+1] : "frontend";
    if (args.includes("--help")) {
      console.log("Usage: node scripts/preflight-env.mjs --target frontend|backend|combined [--json]");
    } else {
      if (index >= 0 && !target) throw new Error("Missing --target value");
      for (const arg of args) if (!["--target",target,"--json"].includes(arg)) throw new Error("Unsupported option");
      const result = inspectReleaseEnv(process.env,target);
      if (args.includes("--json")) console.log(JSON.stringify(result,null,2));
      else {
        console.log("Release environment check:",result.ok ? "PASS" : "FAIL", "(" + target + ")");
        for (const issue of result.errors) console.log("ERROR",issue.key,issue.hint);
        for (const warning of result.warnings) console.log("WARN",warning.key,warning.hint);
      }
      if (!result.ok) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Invalid arguments");
    process.exitCode = 2;
  }
}
