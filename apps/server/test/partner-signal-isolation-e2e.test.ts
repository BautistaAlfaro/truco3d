import { AddressInfo } from "node:net";
import { io as connect, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("2v2 private teammate signals", () => {
  let instance: ServerInstance;
  let url: string;
  const clients: Socket[] = [];
  const ack = (socket: Socket, name: string, payload: unknown) =>
    new Promise<any>(resolve => socket.timeout(5000).emit(name,payload,(error: Error | null,result: unknown)=>resolve(error ? {success:false} : result)));
  beforeAll(async () => {
    instance = createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    url = "http://127.0.0.1:" + (instance.httpServer.address() as AddressInfo).port;
    for (let i=0;i<6;i++) {
      const socket = connect(url,{reconnection:false,transports:["websocket"]});
      clients.push(socket);
      await new Promise<void>((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);});
    }
  });
  afterAll(async () => {
    clients.forEach(socket=>socket.disconnect());
    await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
  });
  it("delivers a signal only to the teammate, never the two rivals", async () => {
    const room = await ack(clients[0],"create_room",{displayName:"A",mode:"2V2",targetScore:15});
    expect(room.success).toBe(true);
    for (let i=1;i<4;i++) {
      const joined = await ack(clients[i],"join_room",{roomId:room.code,displayName:"P"+i});
      expect(joined.success).toBe(true);
      expect(joined.seat).toBe(i);
    }
    const started = new Promise<void>(resolve=>clients[0].once("game_state_updated",()=>resolve()));
    for(const socket of clients.slice(0,4)) socket.emit("set_ready",{ready:true});
    await started;
    expect((await ack(clients[4],"join_as_spectator",{roomId:room.roomId,displayName:"Watcher"})).success).toBe(true);

    const received: number[] = [];
    const visual: number[] = [];
    clients.forEach((socket, i) => socket.on("signal_gesture", event => {
      expect(Object.keys(event).sort()).toEqual(["actorPlayerId", "durationMs", "eventId", "gesture", "issuedAt", "matchGeneration", "roomId", "roundNumber"].sort());
      visual.push(i);
    }));
    clients.forEach((socket,i)=>socket.on("teammate_signal",()=>received.push(i)));
    const result = await ack(clients[0],"send_signal",{signal:"WINK"});
    expect(result.success).toBe(true);
    await new Promise(resolve=>setTimeout(resolve,100));
    expect(received).toEqual([2]);
    expect([...visual].sort()).toEqual([0,1,2,3,4]);

    const repeat = await ack(clients[0],"send_signal",{signal:"WINK"});
    expect(repeat.success).toBe(false);
    await new Promise(resolve=>setTimeout(resolve,50));
    expect(received).toEqual([2]);
    expect([...visual].sort()).toEqual([0,1,2,3,4]);
  }, 15000);
});
