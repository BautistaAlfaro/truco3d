import { AddressInfo } from "node:net";
import { describe, expect, it, vi } from "vitest";
import { io as connect } from "socket.io-client";
import { GameRoom } from "../src/domain/game-room.js";
import { createServer } from "../src/server.js";

describe("bot room transaction rollback",()=>{
  it("does not leak rooms or send success if startGame throws",async()=>{
    const spy=vi.spyOn(GameRoom.prototype,"startGame").mockImplementation(()=>{throw new Error("forced start failure")});
    const app=createServer();
    await new Promise<void>(resolve=>app.httpServer.listen(0,resolve));
    const url="http://127.0.0.1:"+(app.httpServer.address() as AddressInfo).port;
    const socket=connect(url,{transports:["websocket"],reconnection:false});
    try {
      await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});
      const result=await new Promise<any>((resolve,reject)=>socket.timeout(3000).emit("create_room_with_bot",
        {displayName:"Humano",mode:"1V1",targetScore:15},
        (error:Error|null,res:unknown)=>error?reject(error):resolve(res)));
      expect(result.success).toBe(false);
      expect(app.roomManager.getActiveRoomCount()).toBe(0);
    } finally {
      spy.mockRestore();
      socket.disconnect();
      await new Promise<void>(resolve=>app.io.close(()=>resolve()));
    }
  });
});
