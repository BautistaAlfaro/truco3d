export function classifyTouchCardSwipe(dx: number, dy: number, elapsedMs: number) {
  const play = Number.isFinite(dx + dy + elapsedMs) && elapsedMs > 0 && elapsedMs <= 1000 && dy <= -40 && -dy > Math.abs(dx) * 1.4;
  return { play, slap: play && -dy / elapsedMs >= 0.55 };
}
export function classifyTouchLook(startX: number, startY: number, x: number, y: number, elapsedMs: number, width: number, height: number, current: { row: number; col: number }): { row: number; col: number } | null {
  const dx = x - startX; const dy = y - startY;
  if (width <= 0 || height <= 0 || startY < 60 || startY > height * 0.3 || (startX > width * 0.2 && startX < width * 0.8) || elapsedMs <= 0 || elapsedMs > 700 || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.8) return null;
  const col = Math.max(0, Math.min(2, current.col + (dx > 0 ? -1 : 1)));
  return { row: col === 1 ? 0 : 1, col };
}
export class TouchGestureTracker {
  private readonly touches = new Set<number>();
  private candidate: { id: number; x: number; y: number; at: number } | null = null;
  public start(id: number, x: number, y: number, at: number, eligible: boolean): void {
    this.touches.add(id);
    if (this.touches.size > 1) { this.candidate = null; return; }
    this.candidate = eligible ? { id, x, y, at } : null;
  }
  public end(id: number, x: number, y: number, at: number) {
    const candidate = this.candidate; this.touches.delete(id); this.candidate = null;
    return candidate?.id === id && this.touches.size === 0 ? { startX: candidate.x, startY: candidate.y, x, y, elapsed: at - candidate.at } : null;
  }
  public cancelPointer(id: number): void { this.touches.delete(id); this.candidate = null; }
  public cancel(): void { this.touches.clear(); this.candidate = null; }
}
export interface HapticContext { enabled: boolean; reduced: boolean; coarse: boolean; visible: boolean; activated: boolean; seated: boolean; vibrate?: (duration: number) => boolean }
export class HapticGate {
  private readonly seen = new Set<string>();
  public deliver(key: string, context: HapticContext): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key); if (this.seen.size > 64) this.seen.delete(this.seen.values().next().value!);
    if (!context.enabled || context.reduced || !context.coarse || !context.visible || !context.activated || !context.seated || !context.vibrate) return false;
    try { return context.vibrate(20); } catch { return false; }
  }
}
const HAPTIC_KEY = "liars_truco_touch_haptics_v1";
export function getTouchHaptics(): boolean { if (typeof window === "undefined") return false; try { return window.localStorage.getItem(HAPTIC_KEY) === "true"; } catch { return false; } }
export function setTouchHaptics(value: boolean): void { if (typeof window === "undefined") return; try { window.localStorage.setItem(HAPTIC_KEY, String(value)); } catch {} }

export function isTouchLookEligible(pointerType: string, canvasTarget: boolean, modalOpen: boolean, activeHand: boolean, seated: boolean): boolean {
  return pointerType === "touch" && canvasTarget && !modalOpen && activeHand && seated;
}
