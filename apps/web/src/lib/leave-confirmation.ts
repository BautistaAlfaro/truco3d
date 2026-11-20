let pending: Promise<boolean> | null = null;
let resolvePending: ((confirmed: boolean) => void) | null = null;
const listeners = new Set<() => void>();
const STORAGE_KEY = "liars_truco_confirm_active_leave_v1";

export function subscribeLeaveConfirmation(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function isLeaveConfirmationOpen() { return pending !== null; }
export function requestLeaveConfirmation(): Promise<boolean> {
  if (pending) return pending;
  pending = new Promise(resolve => { resolvePending = resolve; });
  listeners.forEach(listener => listener());
  return pending;
}
export function settleLeaveConfirmation(confirmed: boolean) {
  const resolve = resolvePending;
  pending = null; resolvePending = null;
  listeners.forEach(listener => listener());
  resolve?.(confirmed);
}
export function getConfirmActiveLeave(): boolean {
  if (typeof window === "undefined") return true;
  try { return window.localStorage.getItem(STORAGE_KEY) !== "false"; }
  catch { return true; }
}
export function setConfirmActiveLeave(enabled: boolean) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(STORAGE_KEY, String(enabled)); } catch { /* Preference remains safe by default when storage is unavailable. */ }
}
