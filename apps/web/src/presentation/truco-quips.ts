/**
 * LT-051 — Original Argentine Pulpería Truco Quips & Short Call Reactions.
 * Pure, copyright-safe Rioplatense expressions for table atmosphere.
 */

export type QuipCategory =
  | "TRUCO"
  | "RETRUCO"
  | "VALE_CUATRO"
  | "ENVIDO"
  | "QUIERO"
  | "NO_QUIERO"
  | "ROUND_WIN"
  | "ROUND_LOSS";

const QUIP_BANK: Record<QuipCategory, readonly string[]> = {
  TRUCO: [
    "¡Truco, compadre! A ver qué tiene bajo el poncho.",
    "¡Truco! Acá no se viene a mirar el techo.",
    "¡Truco firme! Ponga las cartas sobre la madera."
  ],
  RETRUCO: [
    "¡Quiero Retruco! Que tiemble el farol.",
    "¡Retruco! Si le da el cuero, aguante la parada.",
    "¡Retruco y sin pestañear!"
  ],
  VALE_CUATRO: [
    "¡Quiero Vale Cuatro! Todo o nada en la pulpería.",
    "¡Vale Cuatro! A lo guapo se juega esta mano.",
    "¡Vale Cuatro! Que hable la baraja."
  ],
  ENVIDO: [
    "¡Envido! Vamos a contar ese tanto.",
    "¡Envido primero, después vemos las cartas!",
    "¡Envido! ¿Tiene palo o es puro cuento?"
  ],
  QUIERO: [
    "¡Quiero! Venga esa parada.",
    "¡Quiero y ponga las cartas!",
    "¡Acepto, parroquiano!"
  ],
  NO_QUIERO: [
    "No quiero. Hoy guardo la pólvora.",
    "Paso, esa no la compro.",
    "No quiero, mejor cuidar los tantos."
  ],
  ROUND_WIN: [
    "¡Mano para Nosotros! El paño no miente.",
    "¡Adentro! Así se defiende la mesa.",
    "Punto limpio en la pulpería."
  ],
  ROUND_LOSS: [
    "Se la llevaron ellos. A barajar y dar de nuevo.",
    "Bien jugada por la contra; la próxima es nuestra.",
    "No pasa nada, recién calienta el mate."
  ]
};

export function pickTrucoQuip(category: QuipCategory, seed = 0): string {
  const list = QUIP_BANK[category];
  const idx = Math.abs(Math.floor(seed)) % list.length;
  return list[idx];
}

export function getAllQuipCategories(): readonly QuipCategory[] {
  return Object.keys(QUIP_BANK) as QuipCategory[];
}
