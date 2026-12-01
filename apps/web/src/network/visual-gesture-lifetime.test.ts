import { afterEach, describe, expect, it, vi } from "vitest";
import { SignalType, TrucoEngine } from "@liars-truco/shared";
import { useGameStore } from "../store/game-store";
const transport = vi.hoisted(() => {
  const handlers = new Map<string, (payload: unknown) => void>();
  const socket = { connected: true, on: vi.fn((name: string, handler: (payload: unknown) => void) => { handlers.set(name, handler); }), removeAllListeners: vi.fn(), disconnect: vi.fn() };
  return { handlers, socket };
});
vi.mock("socket.io-client", () => ({ io: () => transport.socket }));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
import { socketClient } from "./socket-client";
afterEach(() => { socketClient.disconnect(); useGameStore.getState().resetGame(); transport.handlers.clear(); vi.useRealTimers(); });
describe("actual socket gesture handler deadlines", () => {
  it("expires staggered actors independently and cancels pending expiry on disconnect/reset", () => {
    vi.useFakeTimers(); vi.setSystemTime(10000);
    const players = [0,1,2,3].map(seat => ({id:`p${seat}`,displayName:`P${seat}`,seat,teamId:seat%2?"b":"a",connected:true,ready:true}));
    const engine = TrucoEngine.createMatch("r",players,[{id:"a",name:"A",playerIds:["p0","p2"],score:0},{id:"b",name:"B",playerIds:["p1","p3"],score:0}],{mode:"2V2",targetScore:15},()=>0.5);
    engine.startNewRound(); useGameStore.getState().setGameState(engine.getPlayerView("p0"));
    socketClient.connect();
    const receive = transport.handlers.get("signal_gesture")!;
    const emit = (actorPlayerId: string) => receive({eventId:globalThis.crypto.randomUUID(),roomId:"r",matchGeneration:0,roundNumber:1,actorPlayerId,gesture:SignalType.WINK,issuedAt:Date.now(),durationMs:1800});
    emit("p0"); vi.advanceTimersByTime(500); emit("p1");
    vi.advanceTimersByTime(1300);
    expect(Object.keys(useGameStore.getState().signalGestures)).toEqual(["p1"]);
    vi.advanceTimersByTime(500); expect(useGameStore.getState().signalGestures).toEqual({});
    emit("p2"); expect(vi.getTimerCount()).toBe(1);
    socketClient.disconnect(); useGameStore.getState().resetGame();
    expect(vi.getTimerCount()).toBe(0); vi.advanceTimersByTime(1800);
    expect(useGameStore.getState().signalGestures).toEqual({});
  });
});
