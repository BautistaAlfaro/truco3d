import { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { io, Socket } from "socket.io-client";
import { afterEach, describe, expect, it } from "vitest";
import { SessionRatings } from "../src/domain/matchmaking.js";
import { createServer, ServerInstance } from "../src/server.js";

let server: ServerInstance;
let clients: Socket[] = [];
afterEach(async () => { clients.forEach(c=>c.disconnect()); clients=[]; await new Promise<void>(resolve=>server.io.close(()=>server.httpServer.close(()=>resolve()))); });
async function setup() {
  server=createServer();
  await new Promise<void>(r=>server.httpServer.listen(0,r));
  const url=`http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
  const connect=async()=>{const socket=io(url,{reconnection:false});clients.push(socket);await new Promise<void>(r=>socket.once("connect",r));return socket;};
  return connect;
}
const emit=(s:Socket,event:string,payload:unknown)=>new Promise<any>(r=>s.timeout(2000).emit(event,payload,(err:Error|null,result:unknown)=>r(err?{success:false,message:err.message}:result)));
const payload=()=>({searchId:randomUUID(),displayName:"Player",mode:"1V1",targetScore:15});

describe("MMR queue socket lifecycle",()=>{
  it("waits without seats, matches two clients, returns matched cancellation settlement and denies room hopping",async()=>{
    const connect=await setup(); const a=await connect(),b=await connect();const pa=payload(),pb=payload();
    const fa=new Promise<any>(r=>a.once("match_found",r));const fb=new Promise<any>(r=>b.once("match_found",r));
    expect(await emit(a,"quick_match",{...pa,mmr:9999,sessionToken:randomUUID()})).toMatchObject({status:"waiting",rating:1000,provisional:true});
    expect(server.roomManager.getActiveRoomCount()).toBe(0);
    expect(await emit(a,"quick_match",pa)).toMatchObject({status:"waiting"});
    expect(await emit(a,"quick_match",payload())).toMatchObject({success:false});
    expect(await emit(b,"quick_match",pb)).toMatchObject({status:"waiting"});
    const [ra,rb]=await Promise.all([fa,fb]); expect(ra.session.roomId).toBe(rb.session.roomId);
    expect(server.roomManager.findRoom(ra.session.roomId)!.players).toHaveLength(2);
    expect(await emit(a,"cancel_match_search",{searchId:pa.searchId})).toMatchObject({status:"matched",session:{roomId:ra.session.roomId}});
    expect(await emit(b,"quick_match",{...payload(),sessionToken:ra.session.sessionToken})).toMatchObject({success:false});
    expect(await emit(a,"create_room",{displayName:"Again",mode:"1V1",targetScore:15})).toMatchObject({success:false});
  });
  it("cancellation is idempotent, stale search replay cannot seat and disconnect removes waiting request",async()=>{
    const connect=await setup();const a=await connect(),b=await connect(); const pa=payload();
    await emit(a,"quick_match",pa);
    expect(await emit(a,"cancel_match_search",{searchId:pa.searchId})).toMatchObject({status:"cancelled"});
    expect(await emit(a,"cancel_match_search",{searchId:pa.searchId})).toMatchObject({status:"cancelled"});
    expect(await emit(a,"quick_match",pa)).toMatchObject({status:"cancelled"});
    await emit(a,"quick_match",payload()); a.disconnect();
    await emit(b,"quick_match",payload());
    await new Promise(r=>setTimeout(r,350));
    expect(server.roomManager.getActiveRoomCount()).toBe(0);
  });
  it("applies observed human outcome once and restores rating only through issued bearer token",async()=>{
    const connect=await setup();const a=await connect(),b=await connect();
    const fa=new Promise<any>(r=>a.once("match_found",r));const fb=new Promise<any>(r=>b.once("match_found",r));
    await emit(a,"quick_match",payload());await emit(b,"quick_match",payload());
    const [ra]=await Promise.all([fa,fb]);const room=server.roomManager.findRoom(ra.session.roomId)!;room.startGame();
    const state=room.engine!.getState();
    Object.assign(state,{phase:"MATCH_END",winnerTeamId:room.players[0].teamId});room.status="FINISHED";
    const broadcast=()=> (server.socketGateway as unknown as {broadcastGameState(target:typeof room):void}).broadcastGameState(room);
    broadcast();broadcast();
    await emit(a,"leave_room",{actionId:randomUUID(),roomId:room.roomId,matchGeneration:0});
    expect(await emit(a,"quick_match",{...payload(),sessionToken:ra.session.sessionToken,mmr:3000})).toMatchObject({status:"waiting",rating:1012});
    const registry=(server.socketGateway as unknown as {sessionRatings:SessionRatings}).sessionRatings;
    expect(registry.receiptCount).toBe(1);expect(server.roomManager.destroyRoom(room.roomId)).toBe(true);
    expect(registry.receiptCount).toBe(0);broadcast();
    expect(registry.receiptCount).toBe(0);expect(registry.get(ra.session.sessionToken)).toBe(1012);
  });

  it("excludes explicit abandonment and bot outcomes from session ratings",async()=>{
    const connect=await setup(); const a=await connect(),b=await connect();
    const fa=new Promise<any>(r=>a.once("match_found",r));const fb=new Promise<any>(r=>b.once("match_found",r));
    await emit(a,"quick_match",payload());await emit(b,"quick_match",payload());const [ra]=await Promise.all([fa,fb]);
    const room=server.roomManager.findRoom(ra.session.roomId)!;room.startGame();
    room.registerAbandonment(room.players[0].id,room.players[0].socketId,0);
    Object.assign(room.engine!.getState(),{phase:"MATCH_END",winnerTeamId:room.players[0].teamId});room.status="FINISHED";
    (server.socketGateway as unknown as {broadcastGameState(target:typeof room):void}).broadcastGameState(room);
    await emit(a,"leave_room",{actionId:randomUUID(),roomId:room.roomId,matchGeneration:0});
    const search=payload();expect(await emit(a,"quick_match",{...search,sessionToken:ra.session.sessionToken})).toMatchObject({rating:1000});
    await emit(a,"cancel_match_search",{searchId:search.searchId});
    const bot=await emit(a,"create_room_with_bot",{displayName:"Bot test",mode:"1V1",targetScore:15});expect(bot.success).toBe(true);
    const botRoom=server.roomManager.findRoom(bot.roomId)!;Object.assign(botRoom.engine!.getState(),{phase:"MATCH_END",winnerTeamId:botRoom.players[0].teamId});botRoom.status="FINISHED";
    (server.socketGateway as unknown as {broadcastGameState(target:typeof botRoom):void}).broadcastGameState(botRoom);
    await emit(a,"leave_room",{actionId:randomUUID(),roomId:bot.roomId,matchGeneration:0});
    expect(await emit(a,"quick_match",{...payload(),sessionToken:bot.sessionToken})).toMatchObject({rating:1000});
  });

  it("entering another room cancels queued search before later opponent arrives",async()=>{
    const connect=await setup();const a=await connect(),b=await connect();const pa=payload();
    await emit(a,"quick_match",pa);
    const room=await emit(a,"create_room",{displayName:"Elsewhere",mode:"1V1",targetScore:15});expect(room.success).toBe(true);
    await emit(b,"quick_match",payload());await new Promise(r=>setTimeout(r,350));
    expect(server.roomManager.getActiveRoomCount()).toBe(1);
    expect(server.roomManager.findRoom(room.roomId)!.players).toHaveLength(1);
  });
});
