import { describe, expect, it } from "vitest";
import { createSpanishDeck, shuffleDeck } from "../src/deck.js";
import { Card, Suit, createCard } from "../src/card.js";
import { calculateEnvido } from "../src/envido.js";
import { CardComparisonResult, compareCards, getTrucoRank } from "../src/truco-rank.js";
import { evaluateTrick, resolveRoundWinner, TrickOutcome } from "../src/round-resolver.js";
import { TrucoEngine } from "../src/engine.js";
import { Player } from "../src/player.js";
import { Team } from "../src/team.js";

const deck = createSpanishDeck();
const values = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

// Independent specification used to cross-check the educational calculator.
function referenceEnvido(hand: readonly Card[]): number {
  const pairs: number[] = [];
  const points = (card: Card) => card.value >= 10 ? 0 : card.value;
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      if (hand[i].suit === hand[j].suit) {
        pairs.push(20 + points(hand[i]) + points(hand[j]));
      }
    }
  }
  return pairs.length ? Math.max(...pairs) : Math.max(...hand.map(points));
}

describe("launch regression: complete 40-card rules invariants", () => {
  it("creates all and only the 40 Spanish Truco cards", () => {
    expect(deck).toHaveLength(40);
    expect(new Set(deck.map(c => c.id)).size).toBe(40);
    for (const suit of Object.values(Suit)) {
      expect(deck.filter(c => c.suit === suit).map(c => c.value).sort((a,b) => a-b)).toEqual(values);
    }
  });

  it("preserves the full deck without mutating input on shuffle", () => {
    const original = deck.map(c => c.id);
    for (const rng of [() => 0, () => 0.37, () => 0.999999]) {
      const shuffled = shuffleDeck(deck, rng);
      expect(shuffled).toHaveLength(40);
      expect(shuffled.map(c => c.id).sort()).toEqual([...original].sort());
    }
    expect(deck.map(c => c.id)).toEqual(original);
  });

  it("compares every ordered pair of cards consistently (1,600 comparisons)", () => {
    const ranks = new Set(deck.map(getTrucoRank));
    expect([...ranks].sort((a,b) => a-b)).toEqual(Array.from({ length: 14 }, (_,i) => i));
    for (const a of deck) for (const b of deck) {
      const expected = Math.sign(getTrucoRank(a) - getTrucoRank(b));
      expect(compareCards(a, b)).toBe(expected);
      expect(compareCards(a, b)).toBe(-compareCards(b, a) || 0);
      if (a.id === b.id) expect(compareCards(a,b)).toBe(CardComparisonResult.TIE);
    }
  });

  it("cross-checks Envido for every legal 3-card hand (9,880 hands)", () => {
    let checked = 0;
    for (let a = 0; a < deck.length; a++) {
      for (let b = a + 1; b < deck.length; b++) {
        for (let c = b + 1; c < deck.length; c++) {
          const hand = [deck[a],deck[b],deck[c]];
          const value = calculateEnvido(hand);
          expect(value).toBe(referenceEnvido(hand));
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(33);
          checked++;
        }
      }
    }
    expect(checked).toBe(9880);
    expect(calculateEnvido([createCard(Suit.ESPADA,1),createCard(Suit.ESPADA,7),createCard(Suit.ESPADA,6)])).toBe(33);
  });

  it("resolves a tie across opposing teams, not within one team", () => {
    const topA = { playerId:"a1",teamId:"a",card:createCard(Suit.ESPADA,3) };
    const topB = { playerId:"b1",teamId:"b",card:createCard(Suit.COPA,3) };
    const teammate = { playerId:"a2",teamId:"a",card:createCard(Suit.BASTO,3) };
    expect(evaluateTrick([topA,topB]).winnerTeamId).toBe("TIE");
    expect(evaluateTrick([topA,teammate]).winnerTeamId).toBe("a");
  });

  it("always resolves the third trick and is symmetric under swapping teams", () => {
    const outcomes: TrickOutcome[] = ["team_a","team_b","TIE"];
    const flip = (v: TrickOutcome): TrickOutcome =>
      v === "team_a" ? "team_b" : v === "team_b" ? "team_a" : "TIE";
    for (const a of outcomes) for (const b of outcomes) for (const c of outcomes) {
      const actual = resolveRoundWinner([a,b,c],"team_a");
      const swapped = resolveRoundWinner([flip(a),flip(b),flip(c)],"team_b");
      expect(actual).not.toBeNull();
      expect(swapped).toBe(flip(actual as TrickOutcome));
    }
    expect(resolveRoundWinner(["TIE","TIE","TIE"],"team_a")).toBe("team_a");
    expect(resolveRoundWinner(["TIE","TIE","TIE"],"team_b")).toBe("team_b");
  });

  it("deals 2v2 without duplicate cards or leaking other players' hands", () => {
    const players: Player[] = [
      { id:"p0",displayName:"A",teamId:"team_a",seat:0,connected:true,ready:true },
      { id:"p1",displayName:"B",teamId:"team_b",seat:1,connected:true,ready:true },
      { id:"p2",displayName:"C",teamId:"team_a",seat:2,connected:true,ready:true },
      { id:"p3",displayName:"D",teamId:"team_b",seat:3,connected:true,ready:true }
    ];
    const teams: Team[] = [
      { id:"team_a",name:"Nosotros",playerIds:["p0","p2"],score:0 },
      { id:"team_b",name:"Ellos",playerIds:["p1","p3"],score:0 }
    ];
    const engine = TrucoEngine.createMatch("qa-room",players,teams,{mode:"2V2",targetScore:15},()=>0.37);
    const initial = engine.startNewRound().state;
    const allCards = [...initial.deck,...Object.values(initial.hands).flat()];
    expect(initial.deck).toHaveLength(28);
    expect(allCards).toHaveLength(40);
    expect(new Set(allCards.map(c => c.id)).size).toBe(40);

    for (const player of players) {
      const view = engine.getPlayerView(player.id);
      expect(view.myHand).toEqual(initial.hands[player.id]);
      expect(view.myHand).toHaveLength(3);
      expect(view.players).toHaveLength(4);
      expect(view.players.every(p => p.cardCount === 3)).toBe(true);
      expect((view as unknown as Record<string,unknown>).hands).toBeUndefined();
      expect((view as unknown as Record<string,unknown>).deck).toBeUndefined();
      const serialized = JSON.parse(JSON.stringify(view)) as Record<string,unknown>;
      expect(serialized.hands).toBeUndefined();
      expect(serialized.deck).toBeUndefined();
      for (const other of players.filter(p=>p.id!==player.id)) {
        expect(view.myHand.some(c => initial.hands[other.id].some(secret => secret.id === c.id))).toBe(false);
      }
    }
  });
});
