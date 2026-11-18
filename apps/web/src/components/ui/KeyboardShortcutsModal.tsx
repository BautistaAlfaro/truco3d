"use client";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer } from "@ui-sdk/core";
import { HelpCircle, Keyboard, X } from "lucide-react";

const SHORTCUTS: Array<{ keys: string; desc: string }> = [
  { keys: "1 / 2 / 3", desc: "Cambiar cámara (POV Jugador / Saloon / Mesa)" },
  { keys: "C", desc: "Colapsar o expandir el selector de cámaras" },
  { keys: "T", desc: "Cantar Truco / Retruco / Vale Cuatro" },
  { keys: "E", desc: "Cantar Envido" },
  { keys: "M", desc: "Irse al Mazo" },
  { keys: "G", desc: "Abrir / cerrar rueda de gestos públicos" },
  { keys: "?", desc: "Mostrar u ocultar esta guía de atajos" },
  { keys: "Esc", desc: "Cerrar modal o menú activo" }
];

export const KeyboardShortcutsModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || !dialogRef.current) return;
    return bindLayer(dialogRef.current, {
      modal: true,
      onDismiss: () => setOpen(false)
    });
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Atajos de teclado"
        title="Atajos de teclado (?)"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-3 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1a0f0a]/85 hover:bg-[#2a1810] border border-[#c59b4f]/35 hover:border-[#c59b4f] text-[#bfa984] hover:text-[#f3e6cc] text-[11px] font-mono shadow-lg backdrop-blur-md transition pointer-events-auto"
      >
        <HelpCircle className="w-3.5 h-3.5 text-[#c59b4f]" />
        <span>Atajos [?]</span>
      </button>

      {open && (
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
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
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
      )}
    </>
  );
};
