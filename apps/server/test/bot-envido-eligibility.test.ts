import { afterEach, describe, expect, it, vi } from "vitest";
import { BOT_SKILL_PROFILES, createCard, Suit } from "@liars-truco/shared";
import { BotPlayer } from "../src/domain/bot-player.js";
import { GameRoom } from "../src/domain/game-room.js";
afterEach(() => vi.useRealTimers());
describe("bot authoritative Envido eligibility", () => {
 it("does not stall a non-pie mano bot with 33 Envido by attempting an illegal call", async () => {
  vi.useFakeTimers();
  const room=new GameRoom("r","ABCDEF",{mode:"2V2",targetScore:15});
  room.addPlayer("human","Human","s0","t0");room.addBotPlayer("bot","Bot");room.addPlayer("mate","Mate","s2","t2");room.addPlayer("rival","Rival","s3","t3");
  room.startGame({seededHands:{bot:[createCard(Suit.ORO,7),createCard(Suit.ORO,6),createCard(Suit.COPA,4)]}});
  const bot=new BotPlayer("bot","Bot",room,undefined,()=>0);room.botPlayers[0]=bot;
  expect(room.engine!.getState().currentTurnPlayerId).toBe("bot");
  expect(room.getPlayerView("bot").availableActions.canCallEnvido).toBe(false);
  const events=vi.fn();bot.notifyStateChange(events);await vi.advanceTimersByTimeAsync(2000);
  expect(events).toHaveBeenCalledOnce();
  expect(room.engine!.getState().envido.status).toBe("IDLE");
  expect(room.engine!.getState().pendingCall?.type).toBe("TRUCO");
  room.engine!.acceptCall("human");bot.notifyStateChange(events);await vi.advanceTimersByTimeAsync(2000);
  expect(room.engine!.getState().currentRound.currentTrickCards.some(card=>card.playerId==="bot")).toBe(true);
  room.dispose();
 });
 it("can legitimately finish a 15-point match on an accepted high-tier Falta before any card", async () => {
  vi.useFakeTimers();
  const room=new GameRoom("r","ABCDEF",{mode:"1V1",targetScore:15});
  room.addPlayer("human","Human","s0","t0");room.addBotPlayer("bot","Bot",BOT_SKILL_PROFILES[3]);
  room.startGame({seededHands:{bot:[createCard(Suit.ESPADA,4),createCard(Suit.COPA,5),createCard(Suit.BASTO,6)]}});
  const bot=new BotPlayer("bot","Bot",room,BOT_SKILL_PROFILES[3],()=>0);room.botPlayers[0]=bot;
  const events=vi.fn();bot.notifyStateChange(events);await vi.advanceTimersByTimeAsync(1500);
  expect(room.engine!.getState().pendingCall?.call).toBe("FALTA_ENVIDO");
  const accepted=room.engine!.acceptCall("human");
  expect(accepted.state.phase).toBe("MATCH_END");
  expect(accepted.state.currentTurnPlayerId).toBeNull();
  expect(accepted.state.currentRound.currentTrickCards).toEqual([]);
  expect(events.mock.calls.flatMap(call=>call[0]).some(event=>event.type==="CARD_PLAYED")).toBe(false);
  room.dispose();
 });

});
