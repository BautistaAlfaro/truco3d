import { describe, expect, it } from "vitest";
import { buildResumeSession } from "./resume-session";

describe("Socket.IO auto-join session snapshot",()=>{
  it("retains the expected seat identity when a reconnect is possible",()=>{
    const resume=buildResumeSession({roomId:"r1",sessionToken:"token",playerId:"p1",displayName:"Gaucho"});
    expect(resume).toEqual({roomId:"r1",sessionToken:"token",expectedPlayerId:"p1",displayName:"Gaucho"});
  });
  it("never attempts a join without complete room credentials",()=>{
    expect(buildResumeSession({roomId:null,sessionToken:"token",playerId:"p1",displayName:"Gaucho"})).toBeNull();
    expect(buildResumeSession({roomId:"r1",sessionToken:null,playerId:"p1",displayName:"Gaucho"})).toBeNull();
    expect(buildResumeSession({roomId:"r1",sessionToken:"token",playerId:null,displayName:"Gaucho"})).toBeNull();
    expect(buildResumeSession({roomId:"r1",sessionToken:"token",playerId:"p1",displayName:"  "})).toBeNull();
  });
});
