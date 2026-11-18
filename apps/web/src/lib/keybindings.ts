export type KeyAction = "envido" | "truco" | "fold" | "signals" | "emotes";

export type Keybindings = Record<KeyAction, string>;

export const KEYBINDINGS_STORAGE_KEY = "liars_truco_keybindings_v1";
export const KEYBINDINGS_CHANGED_EVENT = "liars-truco:keybindings-changed";

export const DEFAULT_KEYBINDINGS: Readonly<Keybindings> = {
  envido: "e",
  truco: "t",
  fold: "m",
  signals: "q",
  emotes: "g"
};

const KEY_ACTIONS: readonly KeyAction[] = [
  "envido",
  "truco",
  "fold",
  "signals",
  "emotes"
];

export function normalizeKeybinding(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length !== 1) return null;
  return trimmed;
}

function notifyKeybindingsChanged(): void {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(new CustomEvent(KEYBINDINGS_CHANGED_EVENT));
    } catch {
      // Ignore environments without CustomEvent
    }
  }
}

export function getKeybindings(): Keybindings {
  const result: Keybindings = { ...DEFAULT_KEYBINDINGS };
  if (typeof window === "undefined") return result;

  try {
    const raw = window.localStorage?.getItem(KEYBINDINGS_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw) as Partial<Record<KeyAction, unknown>>;
    if (!parsed || typeof parsed !== "object") return result;

    for (const action of KEY_ACTIONS) {
      const normalized = normalizeKeybinding(parsed[action]);
      if (normalized) {
        result[action] = normalized;
      }
    }
  } catch {
    return { ...DEFAULT_KEYBINDINGS };
  }

  return result;
}

export function setKeybinding(action: KeyAction, key: string): Keybindings {
  const current = getKeybindings();
  const normalized = normalizeKeybinding(key);
  if (!normalized) return current;

  const next: Keybindings = {
    ...current,
    [action]: normalized
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(KEYBINDINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    notifyKeybindingsChanged();
  }

  return next;
}

export function resetKeybindings(): Keybindings {
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.removeItem(KEYBINDINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    notifyKeybindingsChanged();
  }

  return { ...DEFAULT_KEYBINDINGS };
}
