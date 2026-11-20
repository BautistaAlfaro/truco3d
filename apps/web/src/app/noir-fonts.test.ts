import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
const root=resolve(process.cwd());
describe("locally bundled noir font loading",()=>{
 it("loads actual editorial normal/italic and monospace faces locally with swap",()=>{
  const css=readFileSync(resolve(root,"src/app/noir-landing.css"),"utf8");
  for(const filename of ["InstrumentSerif-Regular.ttf","InstrumentSerif-Italic.ttf","JetBrainsMono-Regular.woff2"]){
   expect(css).toContain(`/fonts/noir/${filename}`);
   const path=resolve(root,"public/fonts/noir",filename);expect(existsSync(path)).toBe(true);
   const bytes=readFileSync(path);expect(bytes.length).toBeGreaterThan(1000);
   expect(readFileSync(resolve(root,"public/fonts/noir/README.md"),"utf8")).toContain(createHash("sha256").update(bytes).digest("hex"));
   expect(bytes.subarray(0,4).toString("hex")).toBe(filename.endsWith("woff2")?"774f4632":"00010000");
  }
  expect((css.match(/@font-face/g)??[]).length).toBeGreaterThanOrEqual(3);
  expect(css).toContain('font-display:swap');
  expect(css).toContain('font-family:"Instrument Serif"');expect(css).toContain('font-family:"JetBrains Mono"');
 });
 it("ships both redistributable licenses and pinned provenance",()=>{
  for(const name of ["InstrumentSerif-OFL.txt","JetBrainsMono-OFL.txt"]){
   expect(readFileSync(resolve(root,"public/fonts/noir",name),"utf8")).toContain("SIL OPEN FONT LICENSE");
  }
  expect(readFileSync(resolve(root,"public/fonts/noir/README.md"),"utf8")).toContain("SHA-256");
 });
});
