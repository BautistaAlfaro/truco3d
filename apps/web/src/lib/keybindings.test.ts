import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_KEYBINDINGS,
  KEYBINDINGS_STORAGE_KEY,
  getKeybindings,
  normalizeKeybinding,
  resetKeybindings,
  setKeybinding
} from "./keybindings";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    }
  };
}

describe("LT-111 — Custom Keybindings", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const localStorage = createMemoryStorage();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage,
      dispatchEvent: () => true
    };
  });

  afterEach(() => {
    (globalThis as unknown as { window: unknown }).window = originalWindow;
  });

  it("returns default keybindings when storage is empty", () => {
    expect(getKeybindings()).toEqual(DEFAULT_KEYBINDINGS);
  });

  it("normalizes uppercase and whitespace-padded single keys", () => {
    expect(normalizeKeybinding(" R ")).toBe("r");
    expect(normalizeKeybinding("Z")).toBe("z");
    expect(normalizeKeybinding("")).toBeNull();
    expect(normalizeKeybinding("   ")).toBeNull();
    expect(normalizeKeybinding("Escape")).toBeNull();
  });

  it("persists normalized overrides and falls back cleanly on invalid input", () => {
    const updated = setKeybinding("envido", " R ");
    expect(updated.envido).toBe("r");
    expect(getKeybindings()).toEqual({
      ...DEFAULT_KEYBINDINGS,
      envido: "r"
    });

    // Invalid multi-character key should not overwrite existing binding
    const unchanged = setKeybinding("truco", "Enter");
    expect(unchanged.truco).toBe(DEFAULT_KEYBINDINGS.truco);
  });

  it("ignores malformed or invalid stored values and resets cleanly", () => {
    globalThis.window.localStorage.setItem(
      KEYBINDINGS_STORAGE_KEY,
      JSON.stringify({ envido: " F ", truco: "Tab", fold: 123 })
    );
    expect(getKeybindings()).toEqual({
      ...DEFAULT_KEYBINDINGS,
      envido: "f"
    });

    const reset = resetKeybindings();
    expect(reset).toEqual(DEFAULT_KEYBINDINGS);
    expect(getKeybindings()).toEqual(DEFAULT_KEYBINDINGS);
  });
});
