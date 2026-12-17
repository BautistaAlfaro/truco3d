export function cameraPolicy(seated: boolean, spectator: boolean, _assigned: boolean, requested: 1 | 2 | 3): { pov: 1 | 2 | 3; fixed: boolean } {
  return { pov: seated || spectator ? 1 : requested, fixed: spectator };
}

export function seatedLookAlpha(previousRoom: string | null, room: string, delta: number): number {
  return previousRoom === room ? 1 - Math.exp(-7.5 * Math.min(delta, 0.05)) : 1;
}

export function firstPersonLookHeight(row: number, col: number, fixedObserver: boolean, aspect = 16 / 9): number {
  if (fixedObserver) return -0.08;
  if (col !== 1) return 0.22;
  if (row === 0) return 0.24;
  const forward = aspect < 0.85 ? -0.42 : -0.70;
  if (row === 2) return forward - 0.20;
  return forward;
}

export function responsiveHandFraming(width: number, height: number) {
  const portrait = height > 0 && width / height < 0.85;
  return { x: portrait ? 0 : -0.028, y: portrait ? 0.19 : 0.17, z: portrait ? 0.615 : 0.605, scale: portrait ? 0.68 : 0.82, rotationX: -0.24 };
}

const ORDINARY_OBSERVER_POSE = { position: [0, 1.10, 1.40] as [number, number, number], lookAt: [0, 0, 0] as [number, number, number], fov: 65 };
export function ordinaryObserverPose(seated: boolean, spectator: boolean, assigned: boolean) {
  return !seated && spectator && !assigned ? ORDINARY_OBSERVER_POSE : null;
}
