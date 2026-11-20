import { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { io, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer } from "../src/server.js";
const server=createServer();const sockets:Socket[]=[];let url:string;
const emit=(socket:Socket,event:string,payload:unknown)=>new Promise<any>(resolve=>socket.timeout(2000).emit(event,payload,(error:Error|null,response:unknown)=>resolve(error?{success:false,message:error.message}:response)));
async function connect(){const socket=io(url,{reconnection:false});sockets.push(socket);await new Promise<void>(r=>socket.once("connect",r));return socket;}
beforeAll(async()=>{await new Promise<void>(r=>server.httpServer.listen(0,r));url=`http://localhost:${(server.httpServer.address() as AddressInfo).port}`;});
afterAll(async()=>{sockets.forEach(s=>s.disconnect());await new Promise<void>(r=>server.io.close(()=>server.httpServer.close(()=>r())));});
describe("invited spectator socket authority and privacy",()=>{
 it("assigns3seats only, rejects outsiders/wrongroom/replays and exposes no hands/deck/private signals/actions",async()=>{
  const players=await Promise.all([connect(),connect(),connect(),connect()]);const viewer=await connect(),attacker=await connect();
  const created=await emit(players[0],"create_room",{displayName:"Host",mode:"2V2",targetScore:15});
  for(let index=1;index<4;index++)expect((await emit(players[index],"join_room",{roomId:created.roomId,displayName:`P${index}`})).success).toBe(true);
  for(const player of players)await emit(player,"set_ready",{ready:true});
  const invitePayload={actionId:randomUUID(),matchGeneration:0};const first=await emit(players[0],"create_spectator_invite",invitePayload);
  expect(first.success).toBe(true);expect(await emit(players[0],"create_spectator_invite",invitePayload)).toEqual(first);
  expect((await emit(attacker,"create_spectator_invite",{actionId:randomUUID(),matchGeneration:0})).success).toBe(false);
  expect((await emit(players[0],"create_spectator_invite",{actionId:randomUUID(),matchGeneration:99})).success).toBe(false);
  const second=await emit(players[0],"create_spectator_invite",{actionId:randomUUID(),matchGeneration:0});const third=await emit(players[0],"create_spectator_invite",{actionId:randomUUID(),matchGeneration:0});
  expect([first.seat.slot,second.seat.slot,third.seat.slot]).toEqual([0,1,2]);expect((await emit(players[0],"create_spectator_invite",{actionId:randomUUID(),matchGeneration:0})).success).toBe(false);
  const wrong=server.roomManager.createRoom({mode:"1V1",targetScore:15});wrong.addPlayer("x","X","sx","tx");wrong.addPlayer("y","Y","sy","ty");wrong.startGame();
  expect((await emit(viewer,"join_as_spectator",{roomId:wrong.roomId,invitationToken:first.invitationToken,displayName:"V"})).success).toBe(false);
  let view:any;const signals=[0,0,0,0,0];[...players,viewer].forEach((socket,index)=>socket.on("teammate_signal",()=>signals[index]++));
  viewer.on("game_state_updated",next=>{view=next;});let roster:any;players[0].on("spectators_updated",next=>{roster=next;});
  const joined=await emit(viewer,"join_as_spectator",{roomId:created.roomId,invitationToken:first.invitationToken,displayName:"V",seat:{hostSeat:3,slot:2}});
  expect(joined.invitedSeat).toEqual(first.seat);expect(joined.spectatorSessionToken).toBeTruthy();
  const repeated=await emit(viewer,"join_as_spectator",{roomId:created.roomId,displayName:"Ordinary retry"});
  expect(repeated.invitedSeat).toEqual(joined.invitedSeat);expect(repeated.spectatorSessionToken).toBe(joined.spectatorSessionToken);expect(repeated.spectatorId).toBe(joined.spectatorId);
  expect(server.roomManager.findRoom(created.roomId)!.invitedSpectatorSeats.size).toBe(3);
  expect((await emit(players[0],"create_spectator_invite",{actionId:randomUUID(),matchGeneration:0})).success).toBe(false);
  const ordinary=await emit(attacker,"join_as_spectator",{roomId:created.roomId,displayName:"Ordinary"});
  expect(ordinary.success).toBe(true);expect(ordinary.invitedSeat).toBeUndefined();expect(ordinary.spectatorSessionToken).toBeUndefined();
  await emit(attacker,"leave_room",{actionId:randomUUID(),roomId:created.roomId});

  expect((await emit(attacker,"join_as_spectator",{roomId:created.roomId,invitationToken:first.invitationToken,displayName:"Replay"})).success).toBe(false);
  await vi.waitFor(()=>expect(view?.myHand).toEqual([]));expect(view).not.toHaveProperty("hands");expect(view).not.toHaveProperty("deck");expect(view.availableActions.canPlayCard).toBe(false);
  expect(JSON.stringify(roster)).not.toContain(joined.spectatorSessionToken);expect(JSON.stringify(roster)).not.toContain(first.invitationToken);
  expect((await emit(viewer,"play_card",{actionId:randomUUID(),cardId:"fake"})).success).toBe(false);
  expect((await emit(viewer,"send_signal",{signal:"WINK"})).success).toBe(false);
  expect((await emit(players[0],"send_signal",{signal:"WINK"})).success).toBe(true);
  await vi.waitFor(()=>expect(signals[2]).toBe(1));expect(signals[1]).toBe(0);expect(signals[3]).toBe(0);expect(signals[4]).toBe(0);
  viewer.disconnect();await vi.waitFor(()=>expect(server.roomManager.findRoom(created.roomId)!.spectators).toHaveLength(0));
  const reconnected=await connect();const resumed=await emit(reconnected,"join_as_spectator",{roomId:created.roomId,spectatorSessionToken:joined.spectatorSessionToken,displayName:"Spoofed"});
  expect(resumed.success).toBe(true);expect(resumed.invitedSeat).toEqual(joined.invitedSeat);expect(server.roomManager.findRoom(created.roomId)!.spectators[0].displayName).toBe("V");
  await emit(reconnected,"leave_room",{actionId:randomUUID(),roomId:created.roomId});expect((await emit(attacker,"join_as_spectator",{roomId:created.roomId,spectatorSessionToken:joined.spectatorSessionToken})).success).toBe(false);
 });
});
