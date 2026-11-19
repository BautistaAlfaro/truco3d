import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { auditPublicAssetReferences } from "./check-public-assets.mjs";

describe("Next public asset reference audit",()=>{
  function fixture() {
    const root=fs.mkdtempSync(path.join(os.tmpdir(),"liars-assets-"));
    const sourceDir=path.join(root,"src");
    const publicDir=path.join(root,"public");
    fs.mkdirSync(sourceDir,{recursive:true});
    fs.mkdirSync(path.join(publicDir,"cards"),{recursive:true});
    fs.writeFileSync(path.join(publicDir,"cards","one.png"),Buffer.alloc(20));
    fs.writeFileSync(path.join(sourceDir,"hero.tsx"),
      "const card = '/cards/one.png'; const missing = '/models/don-renzo.glb';");
    return {root,sourceDir,publicDir};
  }

  it("finds missing models while accepting checked-in card art",()=>{
    const opts=fixture();
    try {
      const report=auditPublicAssetReferences(opts);
      assert.equal(report.checked,2);
      assert.equal(report.ok,false);
      assert.deepEqual(report.missing.map(item=>item.url),["/models/don-renzo.glb"]);
    } finally {fs.rmSync(opts.root,{recursive:true,force:true});}
  });
  it("can flag unexpectedly large assets before deployment",()=>{
    const opts=fixture();
    try {
      const report=auditPublicAssetReferences({...opts,largeBytes:10});
      assert.equal(report.large.length,1);
      assert.equal(report.large[0].url,"/cards/one.png");
    } finally {fs.rmSync(opts.root,{recursive:true,force:true});}
  });
});
