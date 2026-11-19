#!/usr/bin/env node
/**
 * Prepublication rights-review manifest for media served under apps/web/public.
 * A JSON manifest proves only that someone recorded an approval, not that a
 * license is legally valid. Every record requires human verification.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MEDIA_EXTENSIONS = new Set([
  ".mp3", ".m4a", ".wav", ".ogg", ".flac", ".mp4", ".webm", ".mov",
  ".glb", ".gltf", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"
]);
const PRIORITY_FOLDERS = ["audio/", "sounds/", "models/", "concepts/", "launch/"];

function toPortable(file) { return file.split(path.sep).join("/"); }

function walk(dir, root, found=[]) {
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir,entry.name);
    if (entry.isDirectory()) walk(full,root,found);
    else if (entry.isFile() && MEDIA_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      found.push(toPortable(path.relative(root,full)));
    }
  }
  return found;
}

export function needsHumanReview(file) {
  const pathname = toPortable(file);
  return PRIORITY_FOLDERS.some(prefix => pathname.startsWith(prefix)) ||
    [".mp3",".mp4",".webm",".wav",".ogg",".glb",".gltf"].includes(path.posix.extname(pathname).toLowerCase());
}

function validRecord(record) {
  return record?.status === "approved" &&
    typeof record.owner === "string" && record.owner.trim().length > 0 &&
    typeof record.license === "string" && record.license.trim().length > 0 &&
    typeof record.evidence === "string" && record.evidence.trim().length > 0 &&
    typeof record.reviewedBy === "string" && record.reviewedBy.trim().length > 0;
}

export function auditPublicMedia({ publicDir, manifestPath }) {
  const files = walk(publicDir,publicDir).sort();
  let manifest = { assets: {} };
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath,"utf8"));
  }
  if (!manifest || typeof manifest.assets !== "object" || Array.isArray(manifest.assets) || manifest.assets === null) {
    throw new Error("The media rights manifest must contain an assets object");
  }

  const candidates = files.filter(needsHumanReview);
  const unreviewed = candidates.filter(file => !validRecord(manifest.assets[file]));
  const obsoleteRecords = Object.keys(manifest.assets).filter(file => !files.includes(file));
  const highPriority = unreviewed.filter(file => file.startsWith("audio/memes/") || file.startsWith("sounds/"));
  return {
    ok: unreviewed.length === 0 && obsoleteRecords.length === 0,
    inspected: candidates.length,
    approved: candidates.length - unreviewed.length,
    unreviewed,
    highPriority,
    obsoleteRecords
  };
}

function parseArgs(args) {
  const opts = { strict: false, json: false, publicDir: "apps/web/public", manifestPath: "config/release-media-rights.json" };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--strict") opts.strict = true;
    else if (flag === "--json") opts.json = true;
    else if (flag === "--public-dir" && args[i+1]) opts.publicDir = args[++i];
    else if (flag === "--manifest" && args[i+1]) opts.manifestPath = args[++i];
    else if (flag === "--help") return { help: true };
    else throw new Error("Unknown option: " + flag);
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log("node scripts/audit-media-rights.mjs [--strict] [--json] [--public-dir PATH] [--manifest PATH]");
    } else {
      const result = auditPublicMedia({
        publicDir: path.resolve(opts.publicDir),
        manifestPath: path.resolve(opts.manifestPath)
      });
      if (opts.json) console.log(JSON.stringify(result,null,2));
      else {
        console.log("Review candidates:",result.inspected,"approved:",result.approved,"unreviewed:",result.unreviewed.length);
        if (result.highPriority.length) console.log("Priority: inspect voice/meme clips before monetization (" + result.highPriority.length + " items).");
        for (const file of result.unreviewed.slice(0,15)) console.log("REVIEW",file);
        if (result.unreviewed.length > 15) console.log("... and",result.unreviewed.length - 15,"more; use --json for full report");
        for (const file of result.obsoleteRecords.slice(0,15)) console.log("STALE RECORD",file);
      }
      if (!result.ok && opts.strict) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Media audit failed");
    process.exitCode = 2;
  }
}
