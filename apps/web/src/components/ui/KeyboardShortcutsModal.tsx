"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { bindLayer } from "@ui-sdk/core";
import { Keyboard, X } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import {
  KEYBINDINGS_CHANGED_EVENT,
  Keybindings,
  getKeybindings
} from "../../lib/keybindings";

export const KeyboardShortcutsModal: React.FC = () => {
  const open = useGameStore((s) => s.isShortcutsOpen);
  const setOpen = useGameStore((s) => s.setShortcutsOpen);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [keybindings, setKeybindings] = useState<Keybindings>(() => getKeybindings());

  useEffect(() => {
    const sync = () => setKeybindings(getKeybindings());
    sync();
    window.addEventListener(KEYBINDINGS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(KEYBINDINGS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setKeybindings(getKeybindings());
    }
  }, [open]);

  const shortcuts = useMemo(
    () => [
      { keys: "1 / 2 / 3", desc: "Cambiar cámara (POV Jugador / Saloon / Mesa)" },
      { keys: "C", desc: "Colapsar o expandir el selector de cámaras" },
      { keys: `[${keybindings.truco.toUpperCase()}]`, desc: "Cantar Truco / Retruco / Vale Cuatro" },
      { keys: `[${keybindings.envido.toUpperCase()}]`, desc: "Cantar Envido" },
      { keys: `[${keybindings.fold.toUpperCase()}]`, desc: "Irse al Mazo" },
      { keys: `[${keybindings.signals.toUpperCase()}]`, desc: "Abrir / cerrar menú de señas (2v2)" },
      { keys: `[${keybindings.emotes.toUpperCase()}]`, desc: "Abrir / cerrar rueda de gestos públicos" },
      { keys: "?", desc: "Mostrar u ocultar esta guía de atajos" },
      { keys: "Esc", desc: "Cerrar modal o menú activo" }
    ],
    [keybindings]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setOpen(!useGameStore.getState().isShortcutsOpen);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);

  useEffect(() => {
    if (!open || !dialogRef.current) return;
    return bindLayer(dialogRef.current, {
      modal: true,
      onDismiss: () => setOpen(false)
    });
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Atajos de teclado de la pulpería"
        className="w-full max-w-md rounded-2xl pulperia-panel p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#c59b4f]/25 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-[#c59b4f]" />
            <h2 className="text-base font-serif font-black text-[#f3e6cc]">
              Atajos de Teclado
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar atajos"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-[#bfa984] hover:text-[#f3e6cc] hover:bg-white/5 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {shortcuts.map((item) => (
            <div
              key={item.desc}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#120b07] border border-[#c59b4f]/20 text-xs"
            >
              <span className="text-[#f3e6cc]">{item.desc}</span>
              <kbd className="px-2 py-0.5 rounded bg-[#24160e] border border-[#c59b4f]/40 font-mono text-[11px] text-[#e3be74] shrink-0">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
