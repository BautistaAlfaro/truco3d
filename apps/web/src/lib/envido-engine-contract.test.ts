import { describe, expect, it } from "vitest";
import { calculateEnvido as calculateEngineEnvido, createSpanishDeck, Suit } from "@liars-truco/shared";
import { calculateEnvido as calculateWebsiteEnvido, EnvidoCard } from "./envido";

const suitNames: Record<Suit, EnvidoCard["suit"]> = {
  [Suit.ESPADA]: "espadas", [Suit.BASTO]: "bastos",
  [Suit.ORO]: "oros", [Suit.COPA]: "copas"
};

describe("website calculator and authoritative Truco engine equivalence", () => {
  it("returns exactly the same result for every possible legal 3-card hand", () => {
    const deck=createSpanishDeck();
    let checked=0;
    for(let a=0;a<deck.length;a++)for(let b=a+1;b<deck.length;b++)for(let c=b+1;c<deck.length;c++){
      const cards=[deck[a],deck[b],deck[c]];
      const websiteCards=cards.map(card=>({rank:card.value,suit:suitNames[card.suit]}));
      const actual=calculateWebsiteEnvido(websiteCards);
      const expected=calculateEngineEnvido(cards);
      expect(actual, cards.map(card=>card.id).join(" + ")).toBe(expected);
      checked++;
    }
    expect(checked).toBe(9880);
  });

  it("rejects non-deck cards and duplicated cards unlike trusted engine inputs",()=>{
    const good:EnvidoCard[]=[
      {rank:1,suit:"espadas"},{rank:7,suit:"espadas"},{rank:6,suit:"espadas"}
    ];
    expect(calculateWebsiteEnvido(good)).toBe(33);
    expect(calculateWebsiteEnvido([good[0],good[0],good[2]])).toBeNull();
    expect(calculateWebsiteEnvido([{rank:8,suit:"oros"},good[0],good[1]])).toBeNull();
  });
});
