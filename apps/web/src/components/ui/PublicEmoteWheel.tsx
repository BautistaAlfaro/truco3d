"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer } from "@ui-sdk/core";
import { PublicEmoteType } from "@liars-truco/shared";
import {
  Crosshair,
  Crown,
  Hammer,
  Smile,
  Sparkles,
  Wine,
  X
} from "lucide-react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

interface EmoteOption {
  readonly emote: PublicEmoteType;
  readonly label: string;
  readonly phrase: string;
  readonly renderIcon: () => React.ReactNode;
}

const EMOTE_OPTIONS: readonly EmoteOption[] = [
  {
    emote: PublicEmoteType.LAUGH,
    label: "Risa Criolla",
    phrase: "Jaja, lindo cuento...",
    renderIcon: () => <Smile className="w-5 h-5 text-[#e3be74]" />
  },
  {
    emote: PublicEmoteType.TABLE_SLAM,
    label: "Golpear Mesa",
    phrase: "¡A ver quién aguanta!",
    renderIcon: () => <Hammer className="w-5 h-5 text-[#e3be74]" />
  },
  {
    emote: PublicEmoteType.IRONIC_APPLAUSE,
    label: "Aplauso Irónico",
    phrase: "Bravo, maestro...",
    renderIcon: () => <Sparkles className="w-5 h-5 text-[#e3be74]" />
  },
  {
    emote: PublicEmoteType.RAISE_GLASS,
    label: "Levantar Vaso",
    phrase: "¡Salud, parroquiano!",
    renderIcon: () => <Wine className="w-5 h-5 text-[#e3be74]" />
  },
  {
    emote: PublicEmoteType.TIP_HAT,
    label: "Acomodar Sombrero",
    phrase: "Con su permiso...",
    renderIcon: () => <Crown className="w-5 h-5 text-[#e3be74]" />
  },
  {
    emote: PublicEmoteType.POINT_RIVAL,
    label: "Señalar Rival",
    phrase: "Te tengo fichado",
    renderIcon: () => <Crosshair className="w-5 h-5 text-[#e3be74]" />
  }
];

const EMOTE_LOOKUP: Record<PublicEmoteType, EmoteOption> = Object.fromEntries(
  EMOTE_OPTIONS.map((opt) => [opt.emote, opt])
) as Record<PublicEmoteType, EmoteOption>;

export const PublicEmoteWheel: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const isOpen = useGameStore((s) => s.isEmoteWheelOpen);
  const setOpen = useGameStore((s) => s.setEmoteWheelOpen);
  const emoteCooldownUntil = useGameStore((s) => s.emoteCooldownUntil);
  const activePublicEmote = useGameStore((s) => s.activePublicEmote);
  const accessibilitySettings = useGameStore((s) => s.accessibilitySettings);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);

  const [cooldownMs, setCooldownMs] = useState(0);
  const modalRef = useRef<HTMLDivElement>(null);

  const isPlayingHand = gameState?.phase === "PLAYING_HAND";

  useEffect(() => {
    if (!isPlayingHand && isOpen) {
      setOpen(false);
    }
  }, [isPlayingHand, isOpen, setOpen]);

  useEffect(() => {
    const updateCooldown = () => {
      const rem = Math.max(0, emoteCooldownUntil - Date.now());
      setCooldownMs(rem);
      return rem;
    };
    const initial = updateCooldown();
    if (initial <= 0) return;
    const id = setInterval(() => {
      if (updateCooldown() <= 0) {
        clearInterval(id);
      }
    }, 120);
    return () => clearInterval(id);
  }, [emoteCooldownUntil]);

  useEffect(() => {
    if (!isOpen || !isPlayingHand || !modalRef.current) return;
    return bindLayer(modalRef.current, {
      modal: true,
      onDismiss: () => setOpen(false)
    });
  }, [isOpen, isPlayingHand, setOpen]);

  useEffect(() => {
    if (!isPlayingHand) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        (document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (isChatOpen || isSettingsOpen || isCharacterModalOpen || isSignalMenuOpen) {
        return;
      }

      if (e.key.toLowerCase() === "g") {
        e.preventDefault();
        audioManager.playUiClick();
        setOpen(!useGameStore.getState().isEmoteWheelOpen);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlayingHand, isChatOpen, isSettingsOpen, isCharacterModalOpen, isSignalMenuOpen, setOpen]);

  const handleSelectEmote = (emote: PublicEmoteType) => {
    if (Date.now() < emoteCooldownUntil) return;
    audioManager.playUiClick();
    socketClient.sendEmote(emote);
    setOpen(false);
  };

  const activeSpec = activePublicEmote ? EMOTE_LOOKUP[activePublicEmote.emote] : null;
  const onCooldown = cooldownMs > 0;

  return (
    <>
      {/* Live Public Emote Banner */}
      {activePublicEmote && activeSpec && !accessibilitySettings.mutePublicEmotes && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-3 lg:top-16 lg:left-1/2 lg:-translate-x-1/2 z-40 pointer-events-none select-none max-w-[54vw] lg:max-w-md"
        >
          <div className="pulperia-panel rounded-xl px-4 py-2 flex items-center gap-3 border-[#ff9b54]/70 shadow-[0_0_24px_rgba(255,155,84,0.22)]">
            <div className="p-1.5 rounded-lg bg-[#18110d] border border-[#8d603b]">
              {activeSpec.renderIcon()}
            </div>
            <div className="text-left">
              <div className="text-[11px] uppercase tracking-[0.16em] text-[#ff9b54] font-bold">
                {activePublicEmote.senderDisplayName} · {activeSpec.label}
              </div>
              <div className="text-xs italic text-[#f5e6ca]">{activeSpec.phrase}</div>
            </div>
          </div>
        </div>
      )}

      {/* Emote Wheel / Selector Modal */}
      {isOpen && isPlayingHand && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0e0704]/60 backdrop-blur-[2px] p-4 select-none"
          onClick={() => setOpen(false)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-emote-wheel-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md pulperia-panel rounded-2xl p-5 text-[#f3e6cc] border-[#c59b4f]/70 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#c59b4f]/25">
              <div>
                <h2
                  id="public-emote-wheel-title"
                  className="text-sm font-serif font-bold tracking-wider uppercase text-[#f3e6cc]"
                >
                  Gestos Públicos de Mesa
                </h2>
                <p className="text-[11px] text-[#bfa984] mt-0.5">
                  Expresate en la pulpería sin revelar tus cartas
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar gestos públicos"
                onClick={() => setOpen(false)}
                className="text-[#bfa984] hover:text-[#f3e6cc] p-1 rounded-lg hover:bg-[#2a1810] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {onCooldown && (
              <div className="mt-3 px-3 py-1.5 rounded-xl bg-[#271710] border border-[#c59b4f]/40 text-center text-[11px] font-mono text-[#e3be74]">
                Esperá {(cooldownMs / 1000).toFixed(1)}s para hacer otro gesto
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {EMOTE_OPTIONS.map((opt) => (
                <button
                  key={opt.emote}
                  type="button"
                  disabled={onCooldown}
                  onClick={() => handleSelectEmote(opt.emote)}
                  className="flex items-center gap-2.5 p-3 rounded-xl pulperia-card-inset hover:border-[#c59b4f]/75 active:scale-[0.98] disabled:opacity-45 text-left transition"
                >
                  <div className="p-2 rounded-lg bg-[#0f3b28] border border-[#c59b4f]/40 shrink-0">
                    {opt.renderIcon()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-serif font-bold text-[#f3e6cc] truncate">
                      {opt.label}
                    </div>
                    <div className="text-[10px] text-[#bfa984] italic truncate">
                      {opt.phrase}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-[10px] font-mono text-[#bfa984]">
              <span>Atajo: [G] para abrir/cerrar · [ESC] cancelar</span>
              <span>Solo visual</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
