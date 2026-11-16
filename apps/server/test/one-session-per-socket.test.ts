import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { io as connect } from "socket.io-client";
import { createServer } from "../src/server.js";

describe("single authoritative room per connected socket",()=>{
  it("rejects a second room creation or join from the same socket",async()=>{
    const instance=createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    const url="http://127.0.0.1:"+(instance.httpServer.address() as AddressInfo).port;
    const socket=connect(url,{transports:["websocket"],reconnection:false});
    try {
      await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});
      const ack=(event:string,payload:unknown)=>new Promise<any>((resolve,reject)=>
        socket.timeout(3000).emit(event,payload,(e:Error|null,r:unknown)=>e?reject(e):resolve(r)));
      const first=await ack("create_room",{displayName:"Jugador",mode:"1V1"});
      expect(first.success).toBe(true);
      const second=await ack("create_room",{displayName:"Otro",mode:"1V1"});
      expect(second.success).toBe(false);
      const anotherJoin=await ack("join_room",{roomId:first.code,displayName:"Alt"});
      expect(anotherJoin.success).toBe(false);
      expect(instance.roomManager.getActiveRoomCount()).toBe(1);
      expect(instance.roomManager.findRoom(first.roomId)?.players).toHaveLength(1);
    } finally {
      socket.disconnect();
      await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
    }
  });
});
