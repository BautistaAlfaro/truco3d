import { AddressInfo } from "node:net";
import { io } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer } from "../../../server/src/server";
import { useGameStore } from "../store/game-store";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
const server = createServer();
let client: typeof import("./socket-client")["socketClient"];
let raw: ReturnType<typeof io>;
beforeAll(async () => {
  await new Promise<void>(resolve => server.httpServer.listen(0, resolve));
  const url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
  vi.stubEnv("NEXT_PUBLIC_GAME_SERVER_URL", url);
  client = (await import("./socket-client")).socketClient;
  raw = io(url, { reconnection: false });
  await new Promise<void>(resolve => raw.once("connect", resolve));
});
afterAll(async () => {
  client?.disconnect(); raw?.disconnect(); vi.unstubAllEnvs(); useGameStore.getState().resetGame();
  await new Promise<void>(resolve => server.io.close(() => server.httpServer.close(() => resolve())));
});
describe("LT103 spectator transport recovery", () => {
  it("rejoins after a genuine transport loss and clears a rejected finished-table resume", async () => {
    const created: any = await new Promise(resolve => raw.emit("create_room", { displayName: "Host", mode: "1V1", targetScore: 15 }, resolve));
    const room = server.roomManager.findRoom(created.roomId)!;
    room.addPlayer("other", "Other", "fake", "token"); room.startGame();
    await client.joinAsSpectator(created.roomId, "Observer");
    await vi.waitFor(() => expect(useGameStore.getState().gameState?.roomId).toBe(created.roomId));
    const oldId = useGameStore.getState().playerId;
    const transport = client.connect();
    const removed = new Promise<void>(resolve => raw.on("spectators_updated", snapshot => { if (snapshot.spectators.length === 0) resolve(); }));
    transport.io.engine.close();
    await removed;
    // Server registration precedes delivery of the rejoin ACK and snapshots.
    await vi.waitFor(() => {
      expect(room.spectators).toHaveLength(1);
      const recovered = useGameStore.getState();
      expect(recovered.playerId).not.toBe(oldId);
      expect(recovered.playerId).toBe(room.spectators[0].id);
      expect(recovered.spectatorRoster?.spectators).toEqual([{ id: recovered.playerId, displayName: "Observer" }]);
      expect(recovered.gameState?.roomId).toBe(created.roomId);
      expect(recovered.gameState?.myHand).toEqual([]);
    }, { timeout: 6000 });
    room.status = "FINISHED";
    transport.io.engine.close();
    await vi.waitFor(() => expect(useGameStore.getState().roomId).toBeNull(), { timeout: 6000 });
    expect(useGameStore.getState().gameState).toBeNull();
    expect(useGameStore.getState().lastError).toContain("no está en partida");
  }, 16000);
  it("restores invited fixed-seat metadata through genuine transport loss and locks player look/POV setters", async () => {
    const room=server.roomManager.createRoom({mode:"2V2",targetScore:15});
    for(let index=0;index<4;index++)room.addPlayer(`guest-p${index}`,`P${index}`,`fake-${index}`,`token-${index}`);
    room.startGame();const invitation=room.createSpectatorInvitation("guest-p2","fake-2",globalThis.crypto.randomUUID(),0);
    await client.joinAsSpectator(room.roomId,"Invited",false,invitation.invitationToken);
    await vi.waitFor(()=>expect(useGameStore.getState().spectatorSession?.seat).toEqual(invitation.seat));
    const previous=useGameStore.getState().spectatorSession!;const oldId=useGameStore.getState().playerId;
    const originalPov=useGameStore.getState().activePov;const originalLook=useGameStore.getState().currentLook;
    useGameStore.getState().setActivePov(originalPov===1?3:1);useGameStore.getState().setCurrentLook({row:2,col:0});
    expect(useGameStore.getState().activePov).toBe(originalPov);expect(useGameStore.getState().currentLook).toEqual(originalLook);
    const transport=client.connect();transport.io.engine.close();
    await vi.waitFor(()=>{expect(useGameStore.getState().playerId).not.toBe(oldId);expect(useGameStore.getState().spectatorSession).toEqual(previous);expect(room.spectators).toHaveLength(1);expect(useGameStore.getState().gameState?.myHand).toEqual([]);},{timeout:6000});
    await client.leaveRoom();expect(room.invitedSpectatorSeats.size).toBe(0);
  },12000);
  it("clears stale spectator state when a deleted table rejects recovery", async () => {
    const room = server.roomManager.createRoom({ mode: "1V1", targetScore: 15 });
    room.addPlayer("a", "A", "fake-a", "token-a");
    room.addPlayer("b", "B", "fake-b", "token-b");
    room.startGame();
    await client.joinAsSpectator(room.roomId, "Observer");
    await vi.waitFor(() => expect(useGameStore.getState().gameState?.roomId).toBe(room.roomId));
    server.roomManager.destroyRoom(room.roomId);
    client.connect().io.engine.close();
    await vi.waitFor(() => expect(useGameStore.getState().roomId).toBeNull(), { timeout: 6000 });
    expect(useGameStore.getState().gameState).toBeNull();
    expect(useGameStore.getState().spectatorSession).toBeNull();
    expect(useGameStore.getState().spectatorRoster).toBeNull();
    expect(useGameStore.getState().lastError).toContain("no encontrada");
  }, 10000);

  it("renders only validated public visual state and ignores legacy private hints", async () => {
    const room=server.roomManager.createRoom({mode:"2V2",targetScore:15});
    for(let index=0;index<4;index++) room.addPlayer(`visual-p${index}`,`P${index}`,`visual-s${index}`,`visual-t${index}`);
    room.startGame();
    await client.joinAsSpectator(room.roomId,"Visual observer");
    await vi.waitFor(()=>expect(useGameStore.getState().gameState?.roomId).toBe(room.roomId));
    const gesture={eventId:globalThis.crypto.randomUUID(),roomId:room.roomId,matchGeneration:0,roundNumber:1,actorPlayerId:"visual-p0",gesture:"WINK",issuedAt:Date.now(),durationMs:1800};
    server.io.to(room.roomId).emit("teammate_signal",{senderPlayerId:"visual-p0",senderDisplayName:"P0",signal:"WINK",timestamp:Date.now()});
    server.io.to(room.roomId).emit("signal_gesture",gesture);
    await vi.waitFor(()=>expect(useGameStore.getState().signalGestures["visual-p0"]).toEqual(gesture));
    expect(useGameStore.getState().activeTeammateSignal).toBeNull();
    await vi.waitFor(()=>expect(useGameStore.getState().signalGestures).toEqual({}),{timeout:3000});
    expect(useGameStore.getState().gameState?.myHand).toEqual([]);
    room.dispose();
  });

});
