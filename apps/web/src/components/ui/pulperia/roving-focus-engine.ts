import { isTypeaheadKey, createTypeahead, checkedAttrs } from "@ui-sdk/core";

export interface RovingItem {
  id: string;
  name: string;
  moniker?: string;
  disabled?: boolean;
}

export interface RovingState {
  selectedId: string;
  focusedId: string;
}

export type RovingKey =
  | "ArrowRight"
  | "ArrowLeft"
  | "ArrowDown"
  | "ArrowUp"
  | "Home"
  | "End"
  | "Enter"
  | " "
  | "Escape"
  | string;

export function getNextRovingIndex(
  currentIndex: number,
  totalItems: number,
  delta: number,
  loop: boolean = true
): number {
  if (totalItems <= 0) return 0;
  const next = currentIndex + delta;
  if (loop) {
    return (next + totalItems) % totalItems;
  }
  return Math.max(0, Math.min(next, totalItems - 1));
}

export function handleRovingKeyDown<T extends RovingItem>(
  key: string,
  currentId: string,
  items: readonly T[],
  options: {
    orientation?: "horizontal" | "vertical" | "both";
    loop?: boolean;
    typeahead?: ReturnType<typeof createTypeahead>;
  } = {}
): {
  type: "FOCUS" | "SELECT" | "ESCAPE" | "NONE";
  targetId?: string;
} {
  const { orientation = "both", loop = true, typeahead } = options;
  const enabledItems = items.filter((it) => !it.disabled);
  const currentIndex = enabledItems.findIndex((it) => it.id === currentId);
  if (currentIndex === -1) return { type: "NONE" };

  const isHorizontal = orientation === "horizontal" || orientation === "both";
  const isVertical = orientation === "vertical" || orientation === "both";

  let delta: number | null = null;

  switch (key) {
    case "ArrowRight":
      if (isHorizontal) delta = 1;
      break;
    case "ArrowLeft":
      if (isHorizontal) delta = -1;
      break;
    case "ArrowDown":
      if (isVertical) delta = 1;
      break;
    case "ArrowUp":
      if (isVertical) delta = -1;
      break;
    case "Home": {
      const first = enabledItems[0];
      return first ? { type: "FOCUS", targetId: first.id } : { type: "NONE" };
    }
    case "End": {
      const last = enabledItems[enabledItems.length - 1];
      return last ? { type: "FOCUS", targetId: last.id } : { type: "NONE" };
    }
    case "Enter":
    case " ":
      return { type: "SELECT", targetId: currentId };
    case "Escape":
      return { type: "ESCAPE" };
    default:
      if (typeahead && key.length === 1) {
        const labels = enabledItems.map((c) => c.name);
        const matchIdx = typeahead(key, labels, currentIndex);
        if (matchIdx !== -1 && enabledItems[matchIdx]) {
          return { type: "FOCUS", targetId: enabledItems[matchIdx].id };
        }
      }
      break;
  }

  if (delta !== null) {
    const nextIdx = getNextRovingIndex(currentIndex, enabledItems.length, delta, loop);
    const target = enabledItems[nextIdx];
    return target ? { type: "FOCUS", targetId: target.id } : { type: "NONE" };
  }

  return { type: "NONE" };
}

export function getRovingItemAria(
  item: RovingItem,
  selectedId: string,
  focusedId: string
) {
  const isSelected = selectedId === item.id;
  const isFocused = focusedId === item.id;
  const attrs = checkedAttrs(isSelected);

  return {
    role: "radio" as const,
    id: `char-radio-${item.id}`,
    "aria-checked": isSelected,
    "aria-label": `${item.name}${item.moniker ? ` (${item.moniker})` : ""}`,
    tabIndex: isFocused ? 0 : -1,
    "data-selected": isSelected ? "true" : undefined,
    "data-focused": isFocused ? "true" : undefined,
    ...attrs
  };
}
