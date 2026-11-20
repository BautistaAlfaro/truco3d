import { describe, expect, it } from "vitest";
import { SessionRatings, MatchQueue, ratingWindow } from "../src/domain/matchmaking.js";

describe("transient authoritative matchmaking", () => {
  it("uses neutral issued identities, human-only completion once per generation and team average Elo", () => {
    const ratings = new SessionRatings();
    expect(ratings.get("a")).toBe(1000);
    const teams = [["a", "b"], ["c", "d"]];
    const room = {};
    expect(ratings.complete(room, 0, teams, 0, false)).toBe(false);
    expect(ratings.complete(room, 0, teams, 0, true)).toBe(true);
    expect(ratings.get("a")).toBe(1012);
    expect(ratings.get("b")).toBe(1012);
    expect(ratings.get("c")).toBe(988);
    expect(ratings.complete(room, 0, teams, 0, true)).toBe(false);
    expect(ratings.complete(room, 1, teams, 1, true)).toBe(true);
    expect(ratings.get("a")).toBe(999);
  });
  it("bounds canceled-search identity churn and protects active queued/seated tokens", () => {
    let now=0; const active=new Set(["queued","seated"]);
    const ratings=new SessionRatings({now:()=>now,ttlMs:100,capacity:4,protectedTokens:()=>active});
    expect(ratings.issue("queued")).toBe(true);expect(ratings.issue("seated")).toBe(true);
    for(let i=0;i<100;i++) expect(ratings.issue(`cancelled${i}`)).toBe(true);
    expect(ratings.size).toBeLessThanOrEqual(4);
    now=101;
    expect(ratings.trusted("queued")).toBe(true);expect(ratings.trusted("seated")).toBe(true);
    expect(ratings.trusted("cancelled99")).toBe(false);
    expect(ratings.get("cancelled99")).toBe(1000);
    active.clear(); now=202;ratings.prune();expect(ratings.size).toBe(0);
  });
  it("expires inactive rating and never accepts imported/spoofed identities", () => {
    let now=0;const ratings=new SessionRatings({now:()=>now,ttlMs:100,capacity:4});const room={};
    expect(ratings.trusted("spoof")).toBe(false);
    ratings.complete(room,0,[["a"],["b"]],0,true);expect(ratings.get("a")).toBe(1012);
    now=101;expect(ratings.trusted("a")).toBe(false);expect(ratings.get("a")).toBe(1000);
    expect(ratings.complete(room,0,[["a"],["b"]],0,true)).toBe(false);
    expect(ratings.get("a")).toBe(1000);
  });
  it("retains one receipt per live room, releases on disposal and rejects disposed/stale replay", () => {
    const ratings=new SessionRatings({receiptCapacity:1});const room={},other={};
    expect(ratings.complete(room,0,[["a"],["b"]],0,true)).toBe(true);
    expect(ratings.complete(room,1,[["a"],["b"]],0,true)).toBe(true);
    expect(ratings.receiptCount).toBe(1);
    expect(ratings.complete(room,0,[["a"],["b"]],0,true)).toBe(false);
    expect(ratings.complete(other,0,[["c"],["d"]],0,true)).toBe(false);
    ratings.disposeRoom(room);expect(ratings.receiptCount).toBe(0);
    expect(ratings.complete(room,2,[["a"],["b"]],0,true)).toBe(false);
    expect(ratings.complete(other,0,[["c"],["d"]],0,true)).toBe(true);
    ratings.disposeRoom(other);
    for (let index=0;index<100;index++) {
      const finished={};expect(ratings.complete(finished,0,[["c"],["d"]],0,true)).toBe(true);
      expect(ratings.receiptCount).toBe(1);ratings.disposeRoom(finished);expect(ratings.receiptCount).toBe(0);
    }
  });
  it("fails closed instead of evicting actively protected identities at capacity",()=>{
    const ratings=new SessionRatings({capacity:1,protectedTokens:()=>new Set(["active"])});
    expect(ratings.issue("active")).toBe(true);expect(ratings.issue("new")).toBe(false);
    expect(ratings.trusted("active")).toBe(true);expect(ratings.trusted("new")).toBe(false);
  });
  it("widens every ten seconds and pairs FIFO only compatible modes/scores", () => {
    expect(ratingWindow(9999)).toBe(100);
    expect(ratingWindow(10000)).toBe(200);
    const queue = new MatchQueue();
    queue.add({ searchId: "a", socketId: "a", token: "a", displayName: "A", mode: "1V1", targetScore: 15, rating:1000, startedAt:0 });
    queue.add({ searchId: "b", socketId: "b", token: "b", displayName: "B", mode: "1V1", targetScore: 15, rating:1150, startedAt:0 });
    expect(queue.next(9999)).toBeNull();
    expect(queue.next(10000)?.map(t => t.searchId)).toEqual(["a", "b"]);
    expect(queue.size).toBe(0);
  });
  it("cancels by socket and search identity; duplicate cannot replace a waiting request", () => {
    const queue = new MatchQueue();
    const entry = { searchId:"one",socketId:"s",token:"t",displayName:"A", mode:"1V1" as const,targetScore:15 as const,rating:1000,startedAt:0 };
    queue.add(entry);
    expect(() => queue.add({...entry,searchId:"two"})).toThrow();
    expect(queue.cancel("s", "wrong")).toBe(false);
    expect(queue.cancel("s", "one")).toBe(true);
    expect(queue.next(100000)).toBeNull();
  });
  it("balances 2v2 by public session rating without dropping any participant", () => {
    const queue = new MatchQueue();
    [1000,1100,1200,1300].forEach((rating,i)=>queue.add({searchId:`s${i}`,socketId:`s${i}`,token:`t${i}`,displayName:"P",mode:"2V2",targetScore:30,rating,startedAt:0}));
    const group=queue.next(30000)!;
    expect(group).toHaveLength(4);
    expect(group[0].rating+group[2].rating).toBe(group[1].rating+group[3].rating);
  });
});
