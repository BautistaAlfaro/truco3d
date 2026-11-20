"use client";
import { useEffect } from "react";
import { useGameStore } from "../../store/game-store";
import { classifyTouchLook, TouchGestureTracker, isTouchLookEligible } from "../../lib/touch-gameplay";

export function TouchLookControls() {
  useEffect(() => {
    const tracker = new TouchGestureTracker();
    const allowed = (target: EventTarget | null) => {
      const store = useGameStore.getState();
      return isTouchLookEligible("touch", target instanceof Element && target.tagName === "CANVAS", !!document.querySelector("dialog[open], [role='dialog'][aria-modal='true']"), store.gameState?.phase === "PLAYING_HAND", !!store.gameState?.players.some(player => player.id === store.playerId));
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      tracker.start(event.pointerId, event.clientX, event.clientY, event.timeStamp, allowed(event.target));
    };
    const up = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      const gesture = tracker.end(event.pointerId, event.clientX, event.clientY, event.timeStamp);
      if (!gesture || !allowed(event.target)) return;
      const store = useGameStore.getState();
      const look = classifyTouchLook(gesture.startX, gesture.startY, gesture.x, gesture.y, gesture.elapsed, window.innerWidth, window.innerHeight, store.currentLook);
      if (look) store.setCurrentLook(look);
    };
    const pointerCancel = (event: PointerEvent) => tracker.cancelPointer(event.pointerId);
    const cancel = () => tracker.cancel();
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", pointerCancel, { passive: true });
    window.addEventListener("blur", cancel);
    window.addEventListener("scroll", cancel, true);
    return () => {
      tracker.cancel(); window.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", pointerCancel); window.removeEventListener("blur", cancel); window.removeEventListener("scroll", cancel, true);
    };
  }, []);
  return null;
}
