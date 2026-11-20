import { describe, expect, it } from "vitest";
import { SpectatorSeats } from "../src/domain/spectator-seats.js";

describe("bounded invited spectator capabilities",()=>{
 it("reserves exactly three fixed slots per host; idempotent invite and single-use/wrong-room rejection",()=>{
  let sequence=0;const seats=new SpectatorSeats(()=>0,()=>`token-${++sequence}`);seats.sync(0);
  const first=seats.invite("host",2,"a");expect(seats.invite("host",2,"a")).toEqual(first);
  seats.invite("host",2,"b");seats.invite("host",2,"c");expect(()=>seats.invite("host",2,"d")).toThrow();
  const joined=seats.join(first.invitationToken,"socket","Viewer");expect(joined.seat).toEqual({hostPlayerId:"host",hostSeat:2,slot:0});
  expect(()=>seats.join(first.invitationToken,"other","Replay")).toThrow();
  const wrong=new SpectatorSeats(()=>0,()=>"other-token");wrong.sync(0);expect(()=>wrong.join(first.invitationToken,"wrong","Wrong")).toThrow();
 });
 it("expires invitations, retains a reconnect seat for bounded grace then releases, never client-selected",()=>{
  let now=0,sequence=0;const seats=new SpectatorSeats(()=>now,()=>`token-${++sequence}`);seats.sync(0);
  const expired=seats.invite("host",0,"a");now=120001;expect(()=>seats.join(expired.invitationToken,"s","V")).toThrow();
  const invite=seats.invite("host",0,"b");const joined=seats.join(invite.invitationToken,"old","V");
  seats.disconnect("old");now+=59000;expect(seats.resume(joined.sessionToken,"new").seat).toEqual(joined.seat);
  seats.disconnect("new");now+=60001;expect(()=>seats.resume(joined.sessionToken,"late")).toThrow();expect(seats.size).toBe(0);
 });
 it("keeps active guests within the three-seat cap across rematches and releases superseded socket assignments",()=>{
  let sequence=0;const seats=new SpectatorSeats(()=>0,()=>`token-${++sequence}`);seats.sync(0);
  const active=seats.invite("host",0,"active");const pending=seats.invite("host",0,"pending");const joined=seats.join(active.invitationToken,"s","V");
  seats.sync(1);expect(seats.resume(joined.sessionToken,"s").seat).toEqual(joined.seat);expect(()=>seats.join(pending.invitationToken,"other","V")).toThrow();
  const next=seats.invite("host",0,"next");seats.join(next.invitationToken,"s","V");expect(seats.size).toBe(1);expect(()=>seats.resume(joined.sessionToken,"stale")).toThrow();
 });
 it("projects only the requesting active socket assignment and removes it on disconnect/release",()=>{
  let sequence=0;const seats=new SpectatorSeats(()=>0,()=>`token-${++sequence}`);seats.sync(0);
  const invitation=seats.invite("host",0,"active");const joined=seats.join(invitation.invitationToken,"s","V");
  expect(seats.forSocket("s")).toEqual(joined);expect(seats.forSocket("outsider")).toBeNull();
  seats.disconnect("s");expect(seats.forSocket("s")).toBeNull();seats.resume(joined.sessionToken,"new");expect(seats.forSocket("new")?.seat).toEqual(joined.seat);
  seats.release("new");expect(seats.forSocket("new")).toBeNull();
 });
 it("explicit leave, match change and disposal invalidate capabilities with bounded churn",()=>{
  let now=0,sequence=0;const seats=new SpectatorSeats(()=>now,()=>`token-${++sequence}`);seats.sync(0);
  for(let i=0;i<40;i++){const invitation=seats.invite("host",0,`a${i}`);const viewer=seats.join(invitation.invitationToken,`s${i}`,"V");seats.release(`s${i}`);expect(()=>seats.resume(viewer.sessionToken,"x")).toThrow();}
  const invite=seats.invite("host",0,"remaining");seats.sync(1);expect(()=>seats.join(invite.invitationToken,"s","V")).toThrow();
  const next=seats.invite("host",0,"next");seats.clear();expect(()=>seats.join(next.invitationToken,"s","V")).toThrow();expect(seats.size).toBe(0);
 });
});
