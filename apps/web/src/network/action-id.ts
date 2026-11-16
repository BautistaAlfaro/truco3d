/**
 * Unique command identifiers prevent collisions between rapid taps and
 * reconnect retries. Never use Math.random for game action identity.
 */
export function createActionId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return "act_" + uuid;

  const bytes = new Uint8Array(16);
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure random generator unavailable. A secure origin is required.");
  }
  globalThis.crypto.getRandomValues(bytes);
  return "act_" + Array.from(bytes, byte => byte.toString(16).padStart(2,"0")).join("");
}
