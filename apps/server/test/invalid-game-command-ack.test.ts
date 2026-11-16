import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { io as connect } from "socket.io-client";
import { createServer } from "../src/server.js";

describe("malformed command acknowledgement behavior",()=>{
  it("rejects malformed action payloads without throwing or mutating a lobby",async()=>{
    const instance=createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    const url="http://127.0.0.1:"+(instance.httpServer.address() as AddressInfo).port;
    const client=connect(url,{reconnection:false,transports:["websocket"]});
    const ack=(event:string,payload:unknown)=>new Promise<any>((resolve,reject)=>
      client.timeout(3000).emit(event,payload,(e:Error|null,r:unknown)=>e?reject(e):resolve(r)));
    try {
      await new Promise<void>((resolve,reject)=>{client.once("connect",resolve);client.once("connect_error",reject);});
      const before=await ack("play_card",{cardId:"1_espada",actionId:"test1"});
      expect(before.success).toBe(false);

      const room=await ack("create_room",{displayName:"QA",mode:"1V1"});
      expect(room.success).toBe(true);
      for(const payload of [null,{},{"cardId":123,"actionId":"x"},{"cardId":"1_espada","actionId":""}]) {
        const result=await ack("play_card",payload);
        expect(result.success).toBe(false);
      }
      for(const action of ["call_envido","call_truco","accept_call","reject_call","fold"]) {
        for(const payload of [null,{"actionId":""}]) {
          const result=await ack(action,payload);
          expect(result.success).toBe(false);
        }
      }
      const current=instance.roomManager.findRoom(room.roomId);
      expect(current?.status).toBe("LOBBY");
      expect(current?.players).toHaveLength(1);
      expect(client.connected).toBe(true);
    } finally {
      client.disconnect();
      await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
    }
  },12000);
});
