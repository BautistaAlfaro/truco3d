import { describe, expect, it, vi } from "vitest";
import { createCard, Suit, SignalType } from "@liars-truco/shared";
import { GameRoom } from "../src/domain/game-room.js";
describe("152BIS accepted visual gestures",()=>{
 it("splits public visual payload from private teammate hint and never creates opponent bot knowledge",()=>{
  const room=new GameRoom("r","ABCDEF",{mode:"2V2",targetScore:15});room.addPlayer("a","A","sa","ta");room.addBotPlayer("enemy1","E1");room.addBotPlayer("mate","M");room.addBotPlayer("enemy2","E2");room.startGame();
  room.handleSignal("a",SignalType.WINK);
  const events=room.drainSignalGestures();expect(events).toHaveLength(1);expect(Object.keys(events[0]).sort()).toEqual(["actorPlayerId","durationMs","eventId","gesture","issuedAt","matchGeneration","roomId","roundNumber"].sort());
  expect(room.botPlayers.find(b=>b.id==="mate")!.getTeammateSignalRank()).not.toBeNull();expect(room.botPlayers.find(b=>b.id==="enemy1")!.getTeammateSignalRank()).toBeNull();expect(room.drainSignalGestures()).toEqual([]);
  expect(()=>room.handleSignal("a",SignalType.WINK)).toThrow();expect(room.drainSignalGestures()).toEqual([]);room.dispose();
 });
 it("discards visuals after TTL, a new round, and disposal",()=>{
  vi.useFakeTimers();
  const room=new GameRoom("r","ABCDEF",{mode:"2V2",targetScore:15});
  for(let i=0;i<4;i++) room.addPlayer(`p${i}`,`P${i}`,`s${i}`,`t${i}`);
  room.startGame();
  room.handleSignal("p0",SignalType.WINK);vi.advanceTimersByTime(1800);expect(room.drainSignalGestures()).toEqual([]);
  room.handleSignal("p1",SignalType.KISS);room.engine!.startNewRound();expect(room.drainSignalGestures()).toEqual([]);
  room.handleSignal("p2",SignalType.KISS);room.dispose();expect(room.drainSignalGestures()).toEqual([]);
  expect(()=>room.handleSignal("p3",SignalType.WINK)).toThrow();
  vi.useRealTimers();
 });
 it("publishes a bot-pair gesture from its own opening cards without giving opposing bots the hint",()=>{
  const room=new GameRoom("r","ABCDEF",{mode:"2V2",targetScore:15});
  room.addPlayer("human","Human","s0","t0");room.addBotPlayer("rival1","R1");room.addBotPlayer("mate","Mate");room.addBotPlayer("rival2","R2");
  room.startGame({seededHands:{
   rival1:[createCard(Suit.ESPADA,1),createCard(Suit.COPA,4),createCard(Suit.COPA,5)],
   mate:[createCard(Suit.BASTO,4),createCard(Suit.BASTO,5),createCard(Suit.BASTO,6)],
   rival2:[createCard(Suit.ORO,4),createCard(Suit.ORO,5),createCard(Suit.ORO,6)]
  }});
  const delivered=room.collectBotSignals();expect(delivered).toHaveLength(1);
  expect(delivered[0].event).toMatchObject({senderPlayerId:"rival1",signal:SignalType.WINK});
  expect(room.drainSignalGestures()).toMatchObject([{actorPlayerId:"rival1",gesture:SignalType.WINK}]);
  expect(room.botPlayers.find(bot=>bot.id==="rival2")!.getTeammateSignalRank()).toBe(12);
  expect(room.botPlayers.find(bot=>bot.id==="mate")!.getTeammateSignalRank()).toBeNull();
  expect(room.collectBotSignals()).toEqual([]);expect(room.drainSignalGestures()).toEqual([]);room.dispose();
 });

});
