import type { HallTableSnapshot } from "@liars-truco/shared";
import type { HallStationId } from "../store/game-store";

export const HALL_FLOOR_Y = -0.66;
export const PLAYER_EYE_HEIGHT = 1.66;
export const PLAYER_BAR_EYE_HEIGHT = 1.32;
export const PLAYER_COLLISION_RADIUS = 0.42;

export const HALL_BOUNDS = {
  minX: -14.8,
  maxX: 14.8,
  minZ: -3.05,
  maxZ: 5.0
} as const;

export interface HallTableSlot {
  readonly slotIndex: number;
  readonly x: number;
  readonly z: number;
  readonly zone: "HERO" | "NAVE" | "VIP";
  readonly rotationY: number;
}

export const HALL_TABLE_SLOTS: readonly HallTableSlot[] = [
  { slotIndex: 0, x: 0.0, z: 0.0, zone: "HERO", rotationY: 0 },
  { slotIndex: 1, x: -3.6, z: -0.9, zone: "NAVE", rotationY: 0.08 },
  { slotIndex: 2, x: 3.6, z: -0.9, zone: "NAVE", rotationY: -0.08 },
  { slotIndex: 3, x: -3.6, z: 2.6, zone: "NAVE", rotationY: 0.04 },
  { slotIndex: 4, x: 3.6, z: 2.6, zone: "NAVE", rotationY: -0.04 },
  { slotIndex: 5, x: 0.0, z: 3.6, zone: "NAVE", rotationY: 0.12 },
  { slotIndex: 6, x: -7.2, z: -1.1, zone: "NAVE", rotationY: -0.05 },
  { slotIndex: 7, x: -7.2, z: 2.5, zone: "NAVE", rotationY: 0.06 },
  { slotIndex: 8, x: 7.2, z: -1.1, zone: "NAVE", rotationY: 0.05 },
  { slotIndex: 9, x: 7.2, z: 2.5, zone: "NAVE", rotationY: -0.06 },
  { slotIndex: 10, x: -10.8, z: -1.2, zone: "NAVE", rotationY: 0.1 },
  { slotIndex: 11, x: -10.8, z: 2.4, zone: "NAVE", rotationY: -0.1 },
  { slotIndex: 12, x: 10.6, z: -1.1, zone: "NAVE", rotationY: 0.03 },
  { slotIndex: 13, x: 10.6, z: 2.5, zone: "NAVE", rotationY: -0.03 },
  { slotIndex: 14, x: 13.8, z: -0.8, zone: "VIP", rotationY: 0.0 },
  { slotIndex: 15, x: 13.8, z: 2.6, zone: "VIP", rotationY: 0.0 }
] as const;

export interface HallBarStool {
  readonly seatIndex: number;
  readonly x: number;
  readonly z: number;
}

export const HALL_BAR_STOOL_XS = [
  -8.1, -6.3, -4.5, -2.7, -0.9, 0.9, 2.7, 4.5, 6.3, 8.1
] as const;

export const HALL_BAR_STOOLS: readonly HallBarStool[] = HALL_BAR_STOOL_XS.map(
  (x, seatIndex) => ({
    seatIndex,
    x,
    z: -3.35
  })
);

export interface HallStationDef {
  readonly id: HallStationId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly x: number;
  readonly z: number;
  readonly approachX: number;
  readonly approachZ: number;
  readonly approachYaw: number;
  readonly interactRadius: number;
}

export const HALL_STATIONS: readonly HallStationDef[] = [
  {
    id: "MOSTRADOR",
    label: "El Mostrador",
    shortLabel: "Mostrador",
    description: "Barra principal de la pulpería. Sentate a charlar con el cantinero y parroquianos.",
    x: 0.0,
    z: -3.35,
    approachX: 0.0,
    approachZ: -2.25,
    approachYaw: 0.0,
    interactRadius: 2.2
  },
  {
    id: "PIZARRA_TORNEOS",
    label: "La Pizarra de Tiza",
    shortLabel: "Pizarra",
    description: "Torneos abiertos, llaves eliminatorias y próximas manos competitivas.",
    x: -14.7,
    z: -2.2,
    approachX: -13.1,
    approachZ: -2.2,
    approachYaw: Math.PI / 2,
    interactRadius: 2.4
  },
  {
    id: "MESA_MAESTRO",
    label: "La Mesa del Maestro",
    shortLabel: "Maestro",
    description: "Atajo directo a La Mano Perfecta guiada contra Don Renzo, El Chueco y La Turca.",
    x: -13.2,
    z: 3.7,
    approachX: -12.0,
    approachZ: 3.3,
    approachYaw: 0.9,
    interactRadius: 2.3
  },
  {
    id: "CUADRO_HONOR",
    label: "Cuadro de Honor",
    shortLabel: "Honor",
    description: "Registro vivo de mesas activas, rachas y parroquianos destacados de la noche.",
    x: -14.7,
    z: 1.8,
    approachX: -13.1,
    approachZ: 1.8,
    approachYaw: Math.PI / 2,
    interactRadius: 2.4
  },
  {
    id: "EL_RESERVADO",
    label: "El Reservado",
    shortLabel: "El Reservado",
    description: "Alcoba VIP de apuestas altas. Acceso habilitado por trayectoria (sin pagos reales).",
    x: 12.2,
    z: 0.8,
    approachX: 11.4,
    approachZ: 0.8,
    approachYaw: -Math.PI / 2,
    interactRadius: 2.4
  }
] as const;

export interface CircleCollider {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export const HALL_CIRCLE_COLLIDERS: readonly CircleCollider[] = [
  ...HALL_TABLE_SLOTS.map((slot) => ({
    x: slot.x,
    z: slot.z,
    radius: slot.slotIndex === 0 ? 1.15 : 0.95
  })),
  { x: -13.2, z: 3.7, radius: 0.72 }
];

export type AvatarLodTier = 0 | 1 | 2;

export function computeAvatarLodTier(distanceSq: number): AvatarLodTier {
  if (distanceSq <= 64) return 0; // <= 8m: high detail + pulse motion
  if (distanceSq <= 225) return 1; // <= 15m: static seated silhouettes
  return 2; // > 15m: collapsed distant marker
}

export function resolveFreeRoamCollision(
  x: number,
  z: number,
  playerRadius = PLAYER_COLLISION_RADIUS
): { x: number; z: number } {
  let nextX = Math.max(HALL_BOUNDS.minX, Math.min(HALL_BOUNDS.maxX, x));
  let nextZ = Math.max(HALL_BOUNDS.minZ, Math.min(HALL_BOUNDS.maxZ, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const col of HALL_CIRCLE_COLLIDERS) {
      const dx = nextX - col.x;
      const dz = nextZ - col.z;
      const minDist = col.radius + playerRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        if (distSq < 1e-6) {
          nextZ = col.z + minDist;
        } else {
          const dist = Math.sqrt(distSq);
          const push = (minDist - dist) / dist;
          nextX += dx * push;
          nextZ += dz * push;
        }
      }
    }
    nextX = Math.max(HALL_BOUNDS.minX, Math.min(HALL_BOUNDS.maxX, nextX));
    nextZ = Math.max(HALL_BOUNDS.minZ, Math.min(HALL_BOUNDS.maxZ, nextZ));
  }

  return { x: nextX, z: nextZ };
}

export type NearestInteractable =
  | { kind: "BAR_STOOL"; seatIndex: number; label: string; distance: number }
  | { kind: "STATION"; station: HallStationDef; label: string; distance: number }
  | { kind: "TABLE"; table: HallTableSnapshot; slot: HallTableSlot; label: string; distance: number };

export function findNearestInteractable(
  x: number,
  z: number,
  tables: readonly HallTableSnapshot[]
): NearestInteractable | null {
  let best: NearestInteractable | null = null;
  let bestDist = Infinity;

  // Background active tables mapped onto slots 1..15 (slot 0 stays reserved for Hero)
  const visibleTables = tables.slice(0, HALL_TABLE_SLOTS.length - 1);
  for (let i = 0; i < visibleTables.length; i++) {
    const table = visibleTables[i];
    const slot = HALL_TABLE_SLOTS[i + 1];
    const dist = Math.hypot(x - slot.x, z - slot.z);
    if (dist <= 2.35 && dist < bestDist) {
      bestDist = dist;
      best = {
        kind: "TABLE",
        table,
        slot,
        label: `Inspeccionar Mesa ${table.code} (${table.mode})`,
        distance: dist
      };
    }
  }

  for (const station of HALL_STATIONS) {
    const dist = Math.hypot(x - station.x, z - station.z);
    if (dist <= station.interactRadius && dist < bestDist) {
      bestDist = dist;
      best = {
        kind: "STATION",
        station,
        label: station.label,
        distance: dist
      };
    }
  }

  for (const stool of HALL_BAR_STOOLS) {
    const dist = Math.hypot(x - stool.x, z - stool.z);
    if (dist <= 1.45 && dist < bestDist) {
      bestDist = dist;
      best = {
        kind: "BAR_STOOL",
        seatIndex: stool.seatIndex,
        label: `Sentarse en Banqueta #${stool.seatIndex + 1}`,
        distance: dist
      };
    }
  }

  return best;
}
