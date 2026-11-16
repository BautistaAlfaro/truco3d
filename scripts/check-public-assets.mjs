#!/usr/bin/env node
/**
 * Find literal Next.js /public asset references in source and check file presence.
 * Dynamic runtime-generated URLs cannot be discovered by a static scan.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SOURCES = new Set([".ts",".tsx",".js",".jsx",".css"]);
const ASSET_PREFIX = "/(?:launch|models|audio|sounds|cards|concepts)/";
const STATIC_URL = new RegExp("[\\x22\\x27\\x60](" + ASSET_PREFIX + "[^\\x22\\x27\\x60\\s?#<>]+)[\\x22\\x27\\x60]","g");

function sourceFiles(directory, results=[]) {
  if (!fs.existsSync(directory)) return results;
  for (const entry of fs.readdirSync(directory,{withFileTypes:true})) {
    const absolute=path.join(directory,entry.name);
    if(entry.isDirectory()) sourceFiles(absolute,results);
    else if(entry.isFile() && SOURCES.has(path.extname(entry.name)) &&
      !entry.name.includes(".test.") && !entry.name.includes(".spec.")) results.push(absolute);
  }
  return results;
}

export function auditPublicAssetReferences({sourceDir,publicDir,largeBytes=8*1024*1024}) {
  const referenced=new Map();
  const invalid=[];
  const root=path.resolve(publicDir);
  for(const src of sourceFiles(sourceDir)) {
    const text=fs.readFileSync(src,"utf8");
    STATIC_URL.lastIndex=0;
    for(const match of text.matchAll(STATIC_URL)) {
      const url=match[1];
      if(!referenced.has(url)) referenced.set(url,[]);
      referenced.get(url).push(path.relative(sourceDir,src).split(path.sep).join("/"));
    }
  }
  const missing=[], large=[];
  for(const [url, files] of referenced) {
    const full=path.resolve(root,"."+url);
    if(!full.startsWith(root+path.sep)) {
      invalid.push({url,files});
      continue;
    }
    if(!fs.existsSync(full)) {
      missing.push({url,referencedBy:files});
      continue;
    }
    const stats=fs.statSync(full);
    if(!stats.isFile()) invalid.push({url,files});
    else if(stats.size>largeBytes) large.push({url,sizeBytes:stats.size,referencedBy:files});
  }
  return {
    ok:missing.length===0 && invalid.length===0,
    checked:referenced.size,
    missing, invalid, large
  };
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2);
  if(args.some(arg=>!["--strict","--json"].includes(arg))) {
    console.error("Usage: node scripts/check-public-assets.mjs [--json] [--strict]");
    process.exitCode=2;
  } else {
    const report=auditPublicAssetReferences({
      sourceDir:path.resolve("apps/web/src"),
      publicDir:path.resolve("apps/web/public")
    });
    if(args.includes("--json")) console.log(JSON.stringify(report,null,2));
    else {
      console.log("Static asset references:",report.checked,"missing:",report.missing.length,"large:",report.large.length);
      report.missing.slice(0,30).forEach(item=>console.log("MISSING",item.url,"from",item.referencedBy.join(",")));
      report.large.forEach(item=>console.log("LARGE",item.url,Math.round(item.sizeBytes/1024/1024)+" MiB"));
    }
    if(args.includes("--strict") && !report.ok) process.exitCode=1;
  }
}
