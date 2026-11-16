#!/usr/bin/env node
/**
 * Offline, high-confidence token signatures for files tracked by Git.
 * A negative scan is NOT proof that no credentials exist.
 * Never print matched values.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const patterns = [
  { type:"PEM private key", regex:/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
  { type:"GitHub personal access token", regex:/gh[pousr]_[A-Za-z0-9]{36,}/g },
  { type:"GitHub fine-grained token", regex:/github_pat_[A-Za-z0-9_]{35,}/g },
  { type:"AWS access key ID", regex:/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { type:"Stripe live secret", regex:/\bsk_live_[A-Za-z0-9]{16,}\b/g },
  { type:"Slack access token", regex:/\bxox[baprs]-[A-Za-z0-9-]{20,}\b/g }
];

export function scanTextForSecrets(content, file="unknown") {
  const findings=[];
  for (const {type,regex} of patterns) {
    regex.lastIndex=0;
    for (const match of content.matchAll(regex)) {
      const line = content.slice(0,match.index).split(/\r?\n/).length;
      findings.push({file,line,type});
    }
  }
  return findings;
}

export function scanTrackedFiles(root=process.cwd()) {
  const filenames = execFileSync("git",["ls-files","-z"],{
    cwd:root,encoding:"buffer",maxBuffer:16*1024*1024
  }).toString("utf8").split("\0").filter(Boolean);
  const findings=[];
  let checked=0;
  for (const filename of filenames) {
    const full=path.resolve(root,filename);
    if (!full.startsWith(path.resolve(root)+path.sep)) continue;
    let stat;
    try { stat=fs.statSync(full); } catch { continue; }
    if (!stat.isFile() || stat.size>512*1024) continue;
    const bytes=fs.readFileSync(full);
    if (bytes.includes(0)) continue;
    checked++;
    findings.push(...scanTextForSecrets(bytes.toString("utf8"),filename));
  }
  return {ok:findings.length===0,checked,findings};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const extra=process.argv.slice(2);
    if (extra.some(arg=>!["--json"].includes(arg))) throw new Error("Usage: node scripts/scan-tracked-secrets.mjs [--json]");
    const report=scanTrackedFiles();
    if (extra.includes("--json")) console.log(JSON.stringify(report,null,2));
    else {
      console.log(report.ok?"PASS: no high-confidence patterns found":"FAIL: potential tokens in tracked files");
      console.log("Text files scanned:",report.checked);
      report.findings.forEach(finding=>console.log("REVIEW",finding.file,"line "+finding.line,finding.type));
    }
    if(!report.ok) process.exitCode=1;
  } catch(error) {
    console.error(error instanceof Error?error.message:"Scan failed");
    process.exitCode=2;
  }
}
