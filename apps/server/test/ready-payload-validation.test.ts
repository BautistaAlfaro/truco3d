import { AddressInfo } from "node:net";
import { io as connect } from "socket.io-client";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("set_ready payload validation", () => {
  it("rejects nonboolean ready without changing the lobby", async () => {
    const instance=createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    const url="http://127.0.0.1:"+(instance.httpServer.address() as AddressInfo).port;
    const socket=connect(url,{reconnection:false,transports:["websocket"]});
    try {
      await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});
      const ack=(name:string,payload:unknown)=>new Promise<any>((resolve,reject)=>
        socket.timeout(3000).emit(name,payload,(err:Error|null,result:unknown)=>err?reject(err):resolve(result)));
      const created=await ack("create_room",{displayName:"Test",mode:"1V1"});
      expect(created.success).toBe(true);
      expect((await ack("set_ready",{ready:"true"})).success).toBe(false);
      expect(instance.roomManager.findRoom(created.roomId)?.players[0].ready).toBe(false);
      expect((await ack("set_ready",null)).success).toBe(false);
      expect((await ack("set_ready",{ready:true})).success).toBe(true);
      expect(instance.roomManager.findRoom(created.roomId)?.players[0].ready).toBe(true);
    } finally {
      socket.disconnect();
      await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
    }
  });
});
