"use client";

import { useState } from "react";
import { calculateEnvido, RANKS, SUITS, Suit, EnvidoCard } from "../../lib/envido";

const names: Record<Suit, string> = { espadas: "Espadas", bastos: "Bastos", oros: "Oros", copas: "Copas" };
export function EnvidoCalculator() {
  const [cards, setCards] = useState<EnvidoCard[]>([
    { rank: 1, suit: "espadas" }, { rank: 7, suit: "espadas" }, { rank: 12, suit: "copas" }
  ]);
  const result = calculateEnvido(cards);
  function change(index: number, key: keyof EnvidoCard, value: string) {
    setCards(prev => prev.map((card,i) => i === index ? { ...card, [key]: key === "rank" ? Number(value) : value } as EnvidoCard : card));
  }
  return <section className="seo-card" aria-labelledby="envido-calc-title">
    <h2 id="envido-calc-title">CALCULÁ TU ENVIDO</h2>
    <p>Elegí tus tres cartas de la baraja española de 40.</p>
    <div className="envido-grid">{cards.map((card,i) =>
      <div className="envido-card" key={i}>
        <label htmlFor={"card-rank-" + i}>Carta {i+1}: valor</label>
        <select id={"card-rank-" + i} value={card.rank} onChange={e => change(i,"rank",e.target.value)}>
          {RANKS.map(rank => <option key={rank} value={rank}>{rank}</option>)}
        </select>
        <label htmlFor={"card-suit-" + i}>Palo</label>
        <select id={"card-suit-" + i} value={card.suit} onChange={e => change(i,"suit",e.target.value)}>
          {SUITS.map(suit => <option key={suit} value={suit}>{names[suit]}</option>)}
        </select>
      </div>
    )}</div>
    {result === null ? <p className="envido-error" role="alert">Las tres cartas deben ser distintas.</p> :
      <div aria-live="polite"><p>Tu mano tiene</p><div className="envido-result">{result}</div><p>puntos de Envido.</p></div>}
  </section>;
}
