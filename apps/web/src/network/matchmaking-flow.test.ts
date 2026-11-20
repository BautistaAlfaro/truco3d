import { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { io, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer } from "../../../server/src/server";
import { useGameStore } from "../store/game-store";
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
const server=createServer();
let client: typeof import("./socket-client")["socketClient"];
let url:string;
let rival:Socket;
beforeAll(async()=>{await new Promise<void>(r=>server.httpServer.listen(0,r));url=`http://localhost:${(server.httpServer.address() as AddressInfo).port}`;vi.stubEnv("NEXT_PUBLIC_GAME_SERVER_URL",url);client=(await import("./socket-client")).socketClient;});
afterAll(async()=>{client?.disconnect();rival?.disconnect();useGameStore.getState().resetGame();vi.unstubAllEnvs();await new Promise<void>(r=>server.io.close(()=>server.httpServer.close(()=>r())));});
describe("identified client matchmaking",()=>{
  it("cancels pending search without retaining a room or late settlement",async()=>{
    const search=client.quickMatch("Tester").catch(e=>e);
    await client.cancelQuickMatch();
    expect(await search).toBeInstanceOf(Error);
    await new Promise(r=>setTimeout(r,300));
    expect(useGameStore.getState().roomId).toBeNull();expect(server.roomManager.getActiveRoomCount()).toBe(0);
  });
  it("settles a genuine disconnect and can start a fresh search that finds exactly one room",async()=>{
    const search=client.quickMatch("Tester").catch(e=>e);
    client.disconnect(); expect(await search).toBeInstanceOf(Error);
    const found=client.quickMatch("Tester");
    rival=io(url,{reconnection:false});await new Promise<void>(r=>rival.once("connect",r));
    await new Promise(r=>rival.emit("quick_match",{searchId:randomUUID(),displayName:"Rival",mode:"1V1",targetScore:15},r));
    const result=await found;expect(result.success).toBe(true);
    await vi.waitFor(()=>expect(useGameStore.getState().lobbyInfo?.players).toHaveLength(2));
    expect(server.roomManager.getActiveRoomCount()).toBe(1);
    await client.cancelQuickMatch();expect(useGameStore.getState().roomId).not.toBeNull();
  });
});
