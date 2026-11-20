const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
export function createDragMotion() { return { vx: 0, vy: 0, lastX: 0, lastY: 0, pitch: 0, roll: 0, initialized: false }; }
export type DragMotion = ReturnType<typeof createDragMotion>;
export function resetDragMotion(motion: DragMotion): void { motion.vx = 0; motion.vy = 0; motion.pitch = 0; motion.roll = 0; motion.initialized = false; }
export function updateDragMotion(motion: DragMotion, x: number, y: number, delta: number, reduced: boolean): void {
  if (!motion.initialized) { motion.lastX = x; motion.lastY = y; motion.initialized = true; }
  const dt = clamp(Number.isFinite(delta) ? delta : 0.016, 0.004, 0.1);
  const alpha = 1 - Math.exp(-dt * 18);
  motion.vx += (clamp((x - motion.lastX) / dt, -4, 4) - motion.vx) * alpha;
  motion.vy += (clamp((y - motion.lastY) / dt, -4, 4) - motion.vy) * alpha;
  motion.lastX = x; motion.lastY = y;
  motion.pitch = reduced ? 0 : clamp(-motion.vy * 0.075, -0.22, 0.22);
  motion.roll = reduced ? 0 : clamp(-motion.vx * 0.09, -0.28, 0.28);
}
export interface ThrowSample { x: number; y: number; z: number; spin: number; slap: number; dust: number }
export function sampleCardThrow(out: ThrowSample, age: number, from: readonly number[], to: readonly number[], spin: number, strong: boolean, reduced: boolean): void {
  const duration = strong ? 0.28 : 0.38;
  const t = reduced ? 1 : clamp(age / duration, 0, 1);
  const ease = 1 - (1 - t) ** 2;
  const impactAge = age - duration;
  out.x = t === 1 ? to[0] : from[0] + (to[0] - from[0]) * ease;
  out.z = t === 1 ? to[2] : from[2] + (to[2] - from[2]) * ease;
  out.y = (t === 1 ? to[1] : from[1] + (to[1] - from[1]) * ease) + (reduced ? 0 : 4 * t * (1 - t) * 0.11);
  out.spin = reduced ? 0 : clamp(spin, -1.2, 1.2) * (1 - ease);
  out.slap = !reduced && strong && impactAge >= 0 && impactAge < 0.09 ? Math.sin(impactAge / 0.09 * Math.PI) * 0.12 : 0;
  out.y += out.slap * 0.05;
  out.dust = !reduced && strong && impactAge >= 0 && impactAge < 0.28 ? 1 - impactAge / 0.28 : 0;
}
export interface CardReleaseHint { slap?: boolean; x: number; y: number; z: number; spin: number; at: number }
export class CardReleaseCache {
  private readonly hints = new Map<string, CardReleaseHint>();
  public get size() { return this.hints.size; }
  public set(key: string, hint: CardReleaseHint): void { this.hints.delete(key); this.hints.set(key, hint); if (this.hints.size > 3) this.hints.delete(this.hints.keys().next().value!); }
  public get(key: string, now: number): CardReleaseHint | null {
    const hint = this.hints.get(key);
    if (!hint || now - hint.at > 3000 || now < hint.at) { this.hints.delete(key); return null; }
    return hint;
  }
  public reject(key: string): void { this.hints.delete(key); }
  public clear(): void { this.hints.clear(); }
}
export const cardReleaseHints = new CardReleaseCache();
export function acceptsDragPointer(activeId: number, eventId?: number): boolean { return eventId === undefined || activeId === eventId; }

export function canReleaseCard(dragged: boolean, hit: boolean, z: number, canPlay: boolean, pending: boolean): boolean {
  return dragged && hit && Number.isFinite(z) && z < 0.55 && canPlay && !pending;
}
