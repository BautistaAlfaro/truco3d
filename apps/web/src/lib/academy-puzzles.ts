import { calculateEnvido, calculateFaltaEnvidoPoints, Card, createCard, Suit } from "@liars-truco/shared";
import { formatCardName } from "./academy-engine";

export interface TacticalPuzzle {
  readonly id: string;
  readonly title: string;
  readonly situation: string;
  readonly hand: readonly Card[];
  readonly options: readonly {
    readonly id: string;
    readonly label: string;
    readonly isBest: boolean;
    readonly feedback: string;
  }[];
  readonly donRenzoTip: string;
}

export const TACTICAL_PUZZLES: readonly TacticalPuzzle[] = [
  {
    id: "mano_27_envido",
    title: "Sos Mano con 27 de Envido",
    situation:
      "Arranca la mano 0–0. Tenés 7 de Espadas, 10 de Espadas y 4 de Oros. Sos mano y te toca abrir.",
    hand: [createCard(Suit.ESPADA, 7), createCard(Suit.ESPADA, 10), createCard(Suit.ORO, 4)],
    options: [
      {
        id: "call_envido",
        label: "Cantar Envido de entrada",
        isBest: true,
        feedback: `¡Bien! Con ${calculateEnvido([createCard(Suit.ESPADA, 7), createCard(Suit.ESPADA, 10), createCard(Suit.ORO, 4)])} siendo mano, ganás empates en 27 y metés presión desde la primera.`
      },
      {
        id: "stay_silent",
        label: "Callar y tirar el 4 de Oros",
        isBest: false,
        feedback: "Desperdiciás la ventaja de ser mano con 27; si el rival tiene 26 o menos se te escapa el tanto."
      },
      {
        id: "fold",
        label: "Irse al mazo",
        isBest: false,
        feedback: "Nunca te vayas al mazo en primera teniendo un 7 de Espadas y 27 de Envido."
      }
    ],
    donRenzoTip: "Siendo mano, 27 vale casi como 28."
  },
  {
    id: "parda_primera",
    title: "Parda en Primera Baza",
    situation:
      "Empardaron la 1ª baza con un 12. Tenés 1 de Espadas, 6 de Copas y 4 de Bastos. Te toca jugar en segunda.",
    hand: [createCard(Suit.ESPADA, 1), createCard(Suit.COPA, 6), createCard(Suit.BASTO, 4)],
    options: [
      {
        id: "play_ancho",
        label: `Jugar ${formatCardName(createCard(Suit.ESPADA, 1))} ahora`,
        isBest: true,
        feedback: "¡Exacto! Tras parda en primera, quien gana la segunda se lleva la mano inmediatamente."
      },
      {
        id: "save_ancho",
        label: "Guardar el 1 de Espadas para tercera",
        isBest: false,
        feedback: "Si perdés la segunda baza por guardar el Ancho, la mano se termina antes de llegar a tercera."
      }
    ],
    donRenzoTip: "Después de una parda en primera, la segunda es la final."
  },
  {
    id: "falta_en_buenas",
    title: "Falta Envido en Buenas (22–28 a 30)",
    situation:
      "Partida a 30 puntos: vas 22–28 abajo. Tenés 6 de Copas, 7 de Copas y 1 de Bastos (33 de Envido).",
    hand: [createCard(Suit.COPA, 6), createCard(Suit.COPA, 7), createCard(Suit.BASTO, 1)],
    options: [
      {
        id: "call_falta",
        label: "Cantar Falta Envido",
        isBest: true,
        feedback: `¡Brillante! Con 33 no perdés contra nadie. Aunque al rival le faltan solo ${calculateFaltaEnvidoPoints(30, 22, 28)} pts, si acepta te deja a tiro o si dice No Quiero sumás igual.`
      },
      {
        id: "play_silent",
        label: "No cantar Envido y jugar Truco",
        isBest: false,
        feedback: "Teniendo 33 (máximo puntaje posible), regalar el Envido es dejar puntos gratis en la mesa."
      }
    ],
    donRenzoTip: "Con 33 en la mano, el que tiembla es el de enfrente."
  },
  {
    id: "guardar_ancho",
    title: "Responder al 2 en Primera",
    situation:
      "El rival tiró un 2 en primera baza. Tenés 1 de Bastos, 3 de Oros y 5 de Copas.",
    hand: [createCard(Suit.BASTO, 1), createCard(Suit.ORO, 3), createCard(Suit.COPA, 5)],
    options: [
      {
        id: "play_three",
        label: "Matar con el 3 de Oros y guardar el 1 de Bastos",
        isBest: true,
        feedback: "¡Perfecto! El 3 supera al 2 y te guardás el 1 de Bastos para definir segunda o tercera."
      },
      {
        id: "play_ancho",
        label: "Tirar el 1 de Bastos en primera",
        isBest: false,
        feedback: "Gastás tu carta más fuerte cuando el 3 ya alcanzaba para ganar la baza."
      }
    ],
    donRenzoTip: "Matá con lo justo; guardá la pólvora pesada."
  }
];
