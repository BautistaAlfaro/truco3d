import { AddressInfo } from "node:net";
import { io as connect, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("Socket.IO room tenant isolation", () => {
  let instance: ServerInstance;
  let url: string;
  const sockets: Socket[] = [];
  const ack = (socket: Socket, name: string, payload: unknown) =>
    new Promise<any>(resolve=>socket.timeout(5000).emit(name,payload,(error:Error|null,result:unknown)=>resolve(error?{success:false}:result)));

  beforeAll(async () => {
    instance = createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    url = "http://127.0.0.1:"+(instance.httpServer.address() as AddressInfo).port;
    for(let i=0;i<2;i++){
      const socket = connect(url,{reconnection:false});
      sockets.push(socket);
      await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});
    }
  });
  afterAll(async () => {
    sockets.forEach(socket=>socket.disconnect());
    await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
  });

  it("never broadcasts chat from one independent room to another", async () => {
    const roomA = await ack(sockets[0],"create_room",{displayName:"A",mode:"1V1"});
    const roomB = await ack(sockets[1],"create_room",{displayName:"B",mode:"1V1"});
    expect(roomA.success).toBe(true);
    expect(roomB.success).toBe(true);
    expect(roomA.roomId).not.toBe(roomB.roomId);

    const seenA: string[] = [];
    const seenB: string[] = [];
    sockets[0].on("chat_message",(message:{text:string})=>seenA.push(message.text));
    sockets[1].on("chat_message",(message:{text:string})=>seenB.push(message.text));
    sockets[0].emit("send_chat",{text:"Sólo para la sala A"});
    await new Promise(resolve=>setTimeout(resolve,120));

    expect(seenA).toContain("Sólo para la sala A");
    expect(seenB).toEqual([]);
  }, 12000);
});
