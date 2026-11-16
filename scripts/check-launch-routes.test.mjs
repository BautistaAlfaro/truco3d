import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkLaunchRoutes } from "./check-launch-routes.mjs";

function temporaryApp() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"liars-route-"));
  const slugs = ["reglas-del-truco","valor-de-las-cartas","calcular-envido","senas-del-truco","privacidad"];
  const pages = ["page.tsx","jugar/page.tsx","confirmar/page.tsx",...slugs.map(slug=>slug+"/page.tsx"),
    "opengraph-image.tsx","robots.ts","sitemap.ts"];
  for (const file of pages) {
    const dest=path.join(root,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,file.startsWith("confirmar/") ?
      "export const metadata = { robots: {index:false}};" :
      slugs.some(slug=>file.startsWith(slug+"/")) ?
      "export const metadata = { title:'ok', alternates: {canonical:'/example'}};" : "export default function Page(){}");
  }
  return root;
}
describe("public route preflight",()=>{
  it("passes when public routes have SEO metadata and private confirmation is noindex",()=>{
    const root=temporaryApp();
    try { assert.equal(checkLaunchRoutes(root).ok,true); }
    finally { fs.rmSync(root,{recursive:true,force:true}); }
  });
  it("identifies missing files and wrong canonical/noindex settings",()=>{
    const root=temporaryApp();
    try {
      fs.unlinkSync(path.join(root,"opengraph-image.tsx"));
      fs.writeFileSync(path.join(root,"reglas-del-truco/page.tsx"),"export const metadata={title:'ok'};");
      fs.writeFileSync(path.join(root,"confirmar/page.tsx"),"export const metadata={title:'token'};");
      const report=checkLaunchRoutes(root);
      assert.equal(report.ok,false);
      assert.ok(report.missing.includes("opengraph-image.tsx"));
      assert.ok(report.issues.some(issue=>issue.route==="/reglas-del-truco"));
      assert.ok(report.issues.some(issue=>issue.route==="/confirmar"));
    } finally { fs.rmSync(root,{recursive:true,force:true}); }
  });
});
