"use client";

import { useState, useRef, useCallback, useMemo } from "react";
import { announce, createTypeahead } from "@ui-sdk/core";
import {
  handleRovingKeyDown,
  getRovingItemAria,
  RovingItem
} from "./roving-focus-engine";

export interface RovingFocusItemDefinition extends RovingItem {}

export interface UsePulperiaRovingFocusOptions<T extends RovingFocusItemDefinition> {
  items: readonly T[];
  initialSelectedId?: string;
  orientation?: "horizontal" | "vertical" | "both";
  loop?: boolean;
  onSelect?: (item: T) => void;
  onEscape?: () => void;
}

/**
 * Headless Roving Focus, Typeahead, and Selection behavior wired directly to @ui-sdk/core.
 * Compatible with React 18, React 19, Next.js 14, and WAI-ARIA APG standards.
 */
export function usePulperiaRovingFocus<T extends RovingFocusItemDefinition>({
  items,
  initialSelectedId,
  orientation = "both",
  loop = true,
  onSelect,
  onEscape
}: UsePulperiaRovingFocusOptions<T>) {
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || items[0]?.id || ""
  );
  const [focusedId, setFocusedId] = useState<string>(
    initialSelectedId || items[0]?.id || ""
  );

  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const typeahead = useMemo(() => createTypeahead(), []);

  const registerItemRef = useCallback((id: string, el: HTMLElement | null) => {
    if (el) {
      itemRefs.current.set(id, el);
    } else {
      itemRefs.current.delete(id);
    }
  }, []);

  const selectItem = useCallback(
    (id: string) => {
      const target = items.find((it) => it.id === id);
      if (!target || target.disabled) return;
      setSelectedId(id);
      setFocusedId(id);
      onSelect?.(target);
      announce(`Seleccionado: ${target.name}`, { priority: "polite" });
    },
    [items, onSelect]
  );

  const focusItem = useCallback(
    (id: string) => {
      const target = items.find((it) => it.id === id);
      if (!target || target.disabled) return;
      setFocusedId(id);
      const el = itemRefs.current.get(id);
      if (el) {
        el.focus();
      }
    },
    [items]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, currentId: string) => {
      const res = handleRovingKeyDown(e.key, currentId, items, {
        orientation,
        loop,
        typeahead
      });

      if (res.type === "FOCUS" && res.targetId) {
        e.preventDefault();
        focusItem(res.targetId);
      } else if (res.type === "SELECT" && res.targetId) {
        e.preventDefault();
        selectItem(res.targetId);
      } else if (res.type === "ESCAPE") {
        e.preventDefault();
        onEscape?.();
      }
    },
    [items, orientation, loop, typeahead, focusItem, selectItem, onEscape]
  );

  return {
    selectedId,
    focusedId,
    selectItem,
    focusItem,
    registerItemRef,
    handleKeyDown,
    groupProps: {
      role: "radiogroup",
      "aria-label": "Selección de Personaje — Pulpería Noir",
      tabIndex: -1
    },
    getItemProps: (item: T) => {
      const aria = getRovingItemAria(item, selectedId, focusedId);

      return {
        ...aria,
        ref: (el: HTMLElement | null) => registerItemRef(item.id, el),
        onClick: () => selectItem(item.id),
        onFocus: () => setFocusedId(item.id),
        onKeyDown: (e: React.KeyboardEvent) => handleKeyDown(e, item.id)
      };
    }
  };
}
