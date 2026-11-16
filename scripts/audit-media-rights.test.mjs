import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditPublicMedia } from "./audit-media-rights.mjs";

describe("release media provenance audit", () => {
  function setup() {
    const root = mkdtempSync(join(tmpdir(),"liars-assets-"));
    const publicDir = join(root,"public");
    const manifestPath = join(root,"rights.json");
    mkdirSync(join(publicDir,"audio","memes"),{recursive:true});
    mkdirSync(join(publicDir,"models"),{recursive:true});
    mkdirSync(join(publicDir,"cards"),{recursive:true});
    writeFileSync(join(publicDir,"audio","memes","clip.mp3"),"fixture");
    writeFileSync(join(publicDir,"models","don_renzo.glb"),"fixture");
    writeFileSync(join(publicDir,"cards","five.png"),"fixture");
    writeFileSync(manifestPath,JSON.stringify({assets:{}}));
    return {root,publicDir,manifestPath};
  }

  it("flags every unreviewed high-risk public audio/GLB, without treating card art as licensed",() => {
    const opts=setup();
    try {
      const result=auditPublicMedia(opts);
      assert.equal(result.ok,false);
      assert.equal(result.inspected,2);
      assert.equal(result.approved,0);
      assert.deepEqual(result.unreviewed,["audio/memes/clip.mp3","models/don_renzo.glb"]);
      assert.deepEqual(result.highPriority,["audio/memes/clip.mp3"]);
    } finally { rmSync(opts.root,{recursive:true,force:true}); }
  });

  it("requires a complete human-reviewed provenance record",() => {
    const opts=setup();
    try {
      writeFileSync(opts.manifestPath,JSON.stringify({assets:{
        "audio/memes/clip.mp3": {status:"approved",owner:"Artist",license:"Original commissioned recording",evidence:"internal-license-123",reviewedBy:"Producer"},
        "models/don_renzo.glb": {status:"approved",owner:"Studio",license:"Original model",evidence:"authoring-source-002",reviewedBy:"Producer"}
      }}));
      const result=auditPublicMedia(opts);
      assert.equal(result.ok,true);
      assert.equal(result.approved,2);
    } finally { rmSync(opts.root,{recursive:true,force:true}); }
  });

  it("detects stale manifest entries and rejects incomplete approvals",() => {
    const opts=setup();
    try {
      writeFileSync(opts.manifestPath,JSON.stringify({assets:{
        "audio/memes/clip.mp3": {status:"approved",license:"Unknown",owner:"",evidence:"",reviewedBy:""},
        "nonexistent.mp4": {status:"approved",owner:"Somebody",license:"Unknown",evidence:"x",reviewedBy:"Someone"}
      }}));
      const result=auditPublicMedia(opts);
      assert.equal(result.ok,false);
      assert.deepEqual(result.obsoleteRecords,["nonexistent.mp4"]);
      assert.equal(result.unreviewed.includes("audio/memes/clip.mp3"),true);
    } finally { rmSync(opts.root,{recursive:true,force:true}); }
  });
});
