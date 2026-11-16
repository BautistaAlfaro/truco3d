#!/usr/bin/env node
/**
 * Fast, offline contract checks before the public landing is deployed.
 * This does not replace Next.js build, route integration or crawler QA.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const INDEXABLE = ["reglas-del-truco","valor-de-las-cartas","calcular-envido","senas-del-truco","privacidad"];
const NECESSARY = ["page.tsx","jugar/page.tsx","confirmar/page.tsx",
  ...INDEXABLE.map(slug => slug + "/page.tsx"),
  "opengraph-image.tsx","robots.ts","sitemap.ts"];

export function checkLaunchRoutes(appDirectory) {
  const missing = [];
  const issues = [];
  for (const filename of NECESSARY) {
    const absolute = path.join(appDirectory, filename);
    if (!fs.existsSync(absolute)) missing.push(filename);
  }
  for (const slug of INDEXABLE) {
    const filename = slug + "/page.tsx";
    if (missing.includes(filename)) continue;
    const text = fs.readFileSync(path.join(appDirectory,filename),"utf8");
    if (!/export\s+const\s+metadata\b|export\s+(async\s+)?function\s+generateMetadata\b/.test(text)) {
      issues.push({ route:"/" + slug, issue:"No exported page metadata" });
    }
    if (!/canonical\s*:/.test(text)) {
      issues.push({ route:"/" + slug, issue:"Missing route-specific canonical" });
    }
  }
  const confirmationPath = path.join(appDirectory,"confirmar/page.tsx");
  if (fs.existsSync(confirmationPath) && !/index\s*:\s*false/.test(fs.readFileSync(confirmationPath,"utf8"))) {
    issues.push({ route:"/confirmar", issue:"Confirmation token pages must be noindex" });
  }
  return { ok: missing.length === 0 && issues.length === 0, inspected: NECESSARY.length,
    missing, issues };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--json")) {
    console.error("Usage: node scripts/check-launch-routes.mjs [--json]");
    process.exitCode = 2;
  } else {
    const report = checkLaunchRoutes(path.resolve("apps/web/src/app"));
    if (args.includes("--json")) console.log(JSON.stringify(report,null,2));
    else {
      console.log(report.ok ? "PASS: public route contract" : "FAIL: missing/incomplete launch routes");
      for (const file of report.missing) console.log("MISSING",file);
      for (const issue of report.issues) console.log("ISSUE",issue.route,issue.issue);
    }
    if (!report.ok) process.exitCode = 1;
  }
}
