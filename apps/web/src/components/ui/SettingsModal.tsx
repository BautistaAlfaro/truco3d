"use client";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer, checkedAttrs } from "@ui-sdk/core";
import { getTouchHaptics } from "../../lib/touch-gameplay";
import { getHighContrastCards } from "../../lib/card-accessibility";
import { LeaveConfirmationPreference } from "./LeaveConfirmationDialog";
import { Settings, X } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { audioManager, AudioBusType } from "../../presentation/AudioManager";
import { setCardDeckStyle } from "../3d/CardTexture";
import {
  KeyAction,
  Keybindings,
  getKeybindings,
  resetKeybindings,
  setKeybinding
} from "../../lib/keybindings";

const KEY_ACTION_LABELS: ReadonlyArray<{ action: KeyAction; label: string }> = [
  { action: "envido", label: "Cantar Envido" },
  { action: "truco", label: "Cantar Truco" },
  { action: "fold", label: "Irse al Mazo" },
  { action: "signals", label: "Señas (2v2)" },
  { action: "emotes", label: "Gestos Públicos" }
];

export const SettingsModal: React.FC = () => {
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const graphicsSettings = useGameStore((s) => s.graphicsSettings);
  const setGraphicsSettings = useGameStore((s) => s.setGraphicsSettings);
  const deckStyle = useGameStore((s) => s.deckStyle);
  const setDeckStyle = useGameStore((s) => s.setDeckStyle);
  const accessibilitySettings = useGameStore((s) => s.accessibilitySettings);
  const setAccessibilitySettings = useGameStore((s) => s.setAccessibilitySettings);
  const voiceMuted = useGameStore((s) => s.voiceMuted);
  const setVoiceMuted = useGameStore((s) => s.setVoiceMuted);

  const [volumes, setVolumes] = useState<Record<AudioBusType, number>>({
    MASTER: 0.85,
    MUSIC: 0.5,
    AMBIENT: 0.4,
    SFX: 0.8,
    VOICE: 0.9,
    UI: 0.6
  });

  const [memeVolume, setMemeVolume] = useState<number>(0.38);
  const [keybindings, setKeybindingsState] = useState<Keybindings>(() => getKeybindings());
  const [listeningAction, setListeningAction] = useState<KeyAction | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccessibilitySettings({ highContrastCards: getHighContrastCards(), touchHaptics: getTouchHaptics() });
  }, [setAccessibilitySettings]);

  useEffect(() => {
    if (isSettingsOpen) {
      setVolumes(audioManager.getAllVolumes());
      setMemeVolume(audioManager.getMemeVolume());
      setKeybindingsState(getKeybindings());
      setListeningAction(null);
    }
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!isSettingsOpen || !listeningAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setListeningAction(null);
        return;
      }
      const next = setKeybinding(listeningAction, e.key);
      setKeybindingsState(next);
      setListeningAction(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isSettingsOpen, listeningAction]);

  useEffect(() => {
    if (!isSettingsOpen || !dialogRef.current) return;
    return bindLayer(dialogRef.current, {
      modal: true,
      onDismiss: () => setSettingsOpen(false)
    });
  }, [isSettingsOpen, setSettingsOpen]);

  if (!isSettingsOpen) return null;

  const handleVolumeChange = (bus: AudioBusType, val: number) => {
    setVolumes((prev) => ({ ...prev, [bus]: val }));
    audioManager.setVolume(bus, val);
  };

  const handleMemeVolumeChange = (val: number) => {
    setMemeVolume(val);
    audioManager.setMemeVolume(val);
  };

  const handleReset = () => {
    audioManager.resetVolumes();
    setVolumes(audioManager.getAllVolumes());
    setMemeVolume(0.38);
    audioManager.setMemeVolume(0.38);
    setGraphicsSettings({ bloom: true, vignette: true, highQuality: true });
    setAccessibilitySettings({ reduceEffects: false, mutePublicEmotes: false, highContrastCards: false, touchHaptics: false });
    setVoiceMuted(false);
    setKeybindingsState(resetKeybindings());
    setListeningAction(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e0704]/75 backdrop-blur-sm p-4 select-none"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto pulperia-panel rounded-2xl p-6 text-[#f3e6cc]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#c59b4f]/25">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#c59b4f]" />
            <h2
              id="settings-modal-title"
              className="text-lg font-serif font-bold text-[#f3e6cc] tracking-wider"
            >
              CONFIGURACIÓN
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar configuración"
            onClick={() => setSettingsOpen(false)}
            className="text-[#bfa984] hover:text-[#f3e6cc] transition p-1 rounded-lg hover:bg-[#2a1810]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Section */}
        <div className="mt-4 space-y-3">
          <h3 className="text-[11px] uppercase font-mono tracking-[0.2em] text-[#c59b4f] font-bold">
            Audio y Sonido
          </h3>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-xs text-[#f3e6cc]/90 mb-1">
                <span>Volumen Maestro</span>
                <span className="font-mono text-[#e3be74]">
                  {Math.round(volumes.MASTER * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Volumen Maestro"
                min="0"
                max="1"
                step="0.01"
                value={volumes.MASTER}
                onChange={(e) =>
                  handleVolumeChange("MASTER", parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#f3e6cc]/90 mb-1">
                <span>Efectos SFX (Cartas, Golpes)</span>
                <span className="font-mono text-[#e3be74]">
                  {Math.round(volumes.SFX * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Efectos SFX"
                min="0"
                max="1"
                step="0.01"
                value={volumes.SFX}
                onChange={(e) =>
                  handleVolumeChange("SFX", parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#f3e6cc]/90 mb-1">
                <span>Ambiente Pulpería</span>
                <span className="font-mono text-[#e3be74]">
                  {Math.round(volumes.AMBIENT * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Ambiente Pulpería"
                min="0"
                max="1"
                step="0.01"
                value={volumes.AMBIENT}
                onChange={(e) =>
                  handleVolumeChange("AMBIENT", parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#f3e6cc]/90 mb-1">
                <span>Interfaz UI</span>
                <span className="font-mono text-[#e3be74]">
                  {Math.round(volumes.UI * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Interfaz UI"
                min="0"
                max="1"
                step="0.01"
                value={volumes.UI}
                onChange={(e) =>
                  handleVolumeChange("UI", parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#f3e6cc]/90 mb-1">
                <span>Volumen de Voz</span>
                <span className="font-mono text-[#e3be74]">
                  {Math.round(volumes.VOICE * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Volumen de Voz"
                min="0"
                max="1"
                step="0.01"
                value={volumes.VOICE}
                onChange={(e) =>
                  handleVolumeChange("VOICE", parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-[#f3e6cc]/90 cursor-pointer py-1">
              <span>Silenciar micrófonos en mesa</span>
              <input
                type="checkbox"
                aria-label="Silenciar micrófonos en mesa"
                checked={voiceMuted}
                onChange={(e) => setVoiceMuted(e.target.checked)}
                className="accent-[#c59b4f] w-4 h-4 rounded cursor-pointer"
              />
            </label>

            <div>
              <div className="flex justify-between items-center text-xs text-[#f3e6cc] mb-1">
                <span className="font-medium text-[#e3be74]">
                  Audios Memes Argentinos
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => audioManager.playRandomMemeAudio(true)}
                    className="text-[10px] px-2 py-0.5 rounded bg-[#0f3b28] hover:bg-[#185a3e] border border-[#c59b4f]/50 text-[#f3e6cc] font-mono transition"
                  >
                    Probar
                  </button>
                  <span className="font-mono text-[#e3be74] font-bold">
                    {Math.round(memeVolume * 100)}%
                  </span>
                </div>
              </div>
              <input
                type="range"
                aria-label="Audios Memes Argentinos"
                min="0"
                max="1"
                step="0.01"
                value={memeVolume}
                onChange={(e) =>
                  handleMemeVolumeChange(parseFloat(e.target.value))
                }
                className="w-full accent-[#c59b4f] h-1.5 bg-[#120a06] rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Graphics Section */}
        <div className="mt-5 pt-3 border-t border-[#c59b4f]/25 space-y-2.5">
          <h3 className="text-[11px] uppercase font-mono tracking-[0.2em] text-[#c59b4f] font-bold">
            Gráficos 3D &amp; Efectos
          </h3>

          {/* Quality Tier Selector (LT-084) */}
          <div className="p-2.5 rounded-xl pulperia-card-inset space-y-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-[#bfa984]">
              Calidad de Renderizado
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "HIGH", label: "Alta" },
                  { id: "MEDIUM", label: "Media" },
                  { id: "LOW", label: "Baja" }
                ] as const
              ).map((tier) => {
                const active = graphicsSettings.qualityTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      setGraphicsSettings({
                        qualityTier: tier.id,
                        highQuality: tier.id === "HIGH",
                        bloom: tier.id !== "LOW",
                        vignette: tier.id !== "LOW"
                      })
                    }
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition border ${
                      active
                        ? "bg-[#c59b4f] text-[#1a0f0a] border-[#fcd34d]"
                        : "bg-[#120a06] text-[#bfa984] border-[#c59b4f]/25 hover:text-[#f3e6cc]"
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deck Style Selector (LT-086) */}
          <div className="p-2.5 rounded-xl pulperia-card-inset space-y-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-[#bfa984]">
              Estilo de Baraja
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "CLASSIC", label: "Clásica Española" },
                  { id: "MEME", label: "Baraja Meme" }
                ] as const
              ).map((opt) => {
                const active = deckStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDeckStyle(opt.id);
                      setCardDeckStyle(opt.id);
                    }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition border ${
                      active
                        ? "bg-[#0f3b28] text-[#f3e6cc] border-[#4ade80]/60"
                        : "bg-[#120a06] text-[#bfa984] border-[#c59b4f]/25 hover:text-[#f3e6cc]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            {(
              [
                {
                  key: "bloom",
                  label: "Resplandor de Farol (Bloom)",
                  checked: graphicsSettings.bloom
                },
                {
                  key: "vignette",
                  label: "Viñeta Cinematográfica",
                  checked: graphicsSettings.vignette
                },
                {
                  key: "highQuality",
                  label: "Anti-Aliasing de Alta Fidelidad (MSAA)",
                  checked: graphicsSettings.highQuality
                }
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                {...checkedAttrs(opt.checked)}
                className="flex items-center justify-between p-2.5 rounded-xl pulperia-card-inset cursor-pointer hover:border-[#c59b4f]/55 transition"
              >
                <span className="text-xs text-[#f3e6cc]">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) =>
                    setGraphicsSettings({ [opt.key]: e.target.checked })
                  }
                  className="accent-[#0f3b28] w-4 h-4 rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Accessibility & Public Emotes Section */}
        <div className="mt-4 pt-3 border-t border-[#c59b4f]/25 space-y-2.5">
          <h3 className="text-[11px] uppercase font-mono tracking-[0.2em] text-[#c59b4f] font-bold">
            Accesibilidad y Gestos
          </h3>

          <div className="space-y-2">
            {(
              [
                {
                  key: "reduceEffects",
                  label: "Reducir Efectos de Cámara y Animación",
                  checked: accessibilitySettings.reduceEffects
                },
                {
                  key: "touchHaptics",
                  label: "Vibración breve en cantos (si el dispositivo lo permite)",
                  checked: accessibilitySettings.touchHaptics
                },
                {
                  key: "highContrastCards",
                  label: "Palos y señas en alto contraste (modo daltónico)",
                  checked: accessibilitySettings.highContrastCards
                },
                {
                  key: "mutePublicEmotes",
                  label: "Silenciar Gestos Públicos de Mesa",
                  checked: accessibilitySettings.mutePublicEmotes
                }
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                {...checkedAttrs(opt.checked)}
                className="flex items-center justify-between p-2.5 rounded-xl pulperia-card-inset cursor-pointer hover:border-[#c59b4f]/55 transition"
              >
                <span className="text-xs text-[#f3e6cc]">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) =>
                    setAccessibilitySettings({ [opt.key]: e.target.checked })
                  }
                  className="accent-[#0f3b28] w-4 h-4 rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Keybindings Section (LT-111) */}
        <div className="mt-4 pt-3 border-t border-[#c59b4f]/25 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] uppercase font-mono tracking-[0.2em] text-[#c59b4f] font-bold">
              Atajos de Teclado
            </h3>
            <button
              type="button"
              onClick={() => {
                setKeybindingsState(resetKeybindings());
                setListeningAction(null);
              }}
              className="text-[10px] font-mono text-[#bfa984] hover:text-[#e3be74] underline underline-offset-2 transition"
            >
              Restaurar Atajos
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {KEY_ACTION_LABELS.map(({ action, label }) => {
              const isListening = listeningAction === action;
              return (
                <div
                  key={action}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl pulperia-card-inset text-xs"
                >
                  <span className="text-[#f3e6cc]/90">{label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setListeningAction(isListening ? null : action)
                    }
                    className={`min-w-[68px] px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition border ${
                      isListening
                        ? "bg-[#c59b4f] text-[#1a0f0a] border-[#fcd34d] animate-pulse"
                        : "bg-[#120a06] text-[#e3be74] border-[#c59b4f]/35 hover:border-[#c59b4f]"
                    }`}
                  >
                    {isListening
                      ? "Tecla..."
                      : `[${keybindings[action].toUpperCase()}]`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <LeaveConfirmationPreference />

        {/* Actions */}
        <div className="mt-6 pt-3 border-t border-[#c59b4f]/25 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-[#bfa984] hover:text-[#e3be74] transition underline underline-offset-2"
          >
            Restablecer Valores
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="px-4 py-2 pulperia-baize-surface hover:brightness-110 text-[#f3e6cc] font-serif font-bold text-xs rounded-xl transition tracking-wider uppercase"
          >
            Guardar y Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
