import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scanTextForSecrets } from "./scan-tracked-secrets.mjs";

describe("tracked-secret pattern scan",()=>{
  it("finds a synthetic GitHub token without revealing its value",()=>{
    const sample="const token='"+"ghp_"+"a".repeat(36)+"';";
    const result=scanTextForSecrets("safe\n"+sample,"src/config.ts");
    assert.equal(result.length,1);
    assert.equal(result[0].file,"src/config.ts");
    assert.equal(result[0].line,2);
    assert.equal(result[0].type,"GitHub personal access token");
    assert.equal(JSON.stringify(result).includes("a".repeat(36)),false);
  });
  it("detects a synthetic PEM key header and AWS access key ID",()=>{
    const pem="-----BEGIN "+"PRIVATE KEY-----";
    const aws="AKIA"+"B".repeat(16);
    const result=scanTextForSecrets(pem+"\n"+aws,"secrets.txt");
    assert.equal(result.length,2);
  });
  it("does not report placeholders or ordinary environment variable names",()=>{
    const result=scanTextForSecrets("WAITLIST_RESEND_API_KEY=\\nNEXT_PUBLIC_GA4_ID=G-XXXX\\nREPLACE_ME=abc","example.env");
    assert.deepEqual(result,[]);
  });
});
