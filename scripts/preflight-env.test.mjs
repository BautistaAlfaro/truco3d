import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inspectReleaseEnv } from "./preflight-env.mjs";

const frontend = {
  NEXT_PUBLIC_SITE_URL:"https://liarstruco.vercel.app",
  NEXT_PUBLIC_GAME_SERVER_URL:"https://liars-backend.onrender.com",
  NEXT_PUBLIC_WAITLIST_ENABLED:"false",
  NEXT_PUBLIC_LIARS_TRUCO_LIVE:"false"
};
const backend = { CLIENT_ORIGIN:"https://liarstruco.vercel.app",NODE_ENV:"production" };

describe("deployment preflight without secret logging",() => {
  it("accepts beta frontend and backend origins with waitlist disabled",() => {
    assert.equal(inspectReleaseEnv(frontend,"frontend").ok,true);
    assert.equal(inspectReleaseEnv(backend,"backend").ok,true);
    assert.equal(inspectReleaseEnv({...frontend,...backend},"combined").ok,true);
  });

  it("blocks localhost and missing public backend URL",() => {
    const invalid=inspectReleaseEnv({...frontend,NEXT_PUBLIC_SITE_URL:"http://localhost:3000",NEXT_PUBLIC_GAME_SERVER_URL:""},"frontend");
    assert.equal(invalid.ok,false);
    assert.ok(invalid.errors.some(issue => issue.key==="NEXT_PUBLIC_SITE_URL"));
    assert.ok(invalid.errors.some(issue => issue.key==="NEXT_PUBLIC_GAME_SERVER_URL"));
  });

  it("blocks enabling an unconfigured waitlist",() => {
    const invalid=inspectReleaseEnv({...frontend,NEXT_PUBLIC_WAITLIST_ENABLED:"true"},"frontend");
    assert.equal(invalid.ok,false);
    assert.ok(invalid.errors.some(issue => issue.key==="WAITLIST_RESEND_API_KEY"));
    assert.ok(invalid.errors.some(issue => issue.key==="WAITLIST_SIGNING_SECRET"));
  });

  it("does not display credentials or reveal values in errors",() => {
    const secret="SUPER_SECRET_STRING_DO_NOT_PRINT";
    const invalid=inspectReleaseEnv({...frontend,NEXT_PUBLIC_PRIVATE_ACCESS_TOKEN:secret},"frontend");
    assert.equal(invalid.ok,false);
    assert.ok(invalid.errors.some(issue => issue.key==="NEXT_PUBLIC_PRIVATE_ACCESS_TOKEN"));
    assert.equal(JSON.stringify(invalid).includes(secret),false);
  });

  it("verifies backend origin agrees with frontend and optional room cap",() => {
    const invalid=inspectReleaseEnv({...frontend,...backend,CLIENT_ORIGIN:"https://elsewhere.example",MAX_ACTIVE_ROOMS:"0"},"combined");
    assert.equal(invalid.ok,false);
    assert.ok(invalid.errors.some(issue => issue.key==="CLIENT_ORIGIN"));
    assert.ok(invalid.errors.some(issue => issue.key==="MAX_ACTIVE_ROOMS"));
  });
});
