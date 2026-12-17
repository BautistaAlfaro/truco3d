"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Spade, X } from "lucide-react";
import { PublicEmoteType, SignalType } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import {
  KEYBINDINGS_CHANGED_EVENT,
  Keybindings,
  getKeybindings
} from "../../lib/keybindings";

function useCustomKeybindings(): Keybindings {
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

  return keybindings;
}

export type RadialMenuState = "CLOSED" | "ROOT" | "CANTAR" | "SENAS" | "GESTOS";

export type RadialCallId =
  | "call_envido"
  | "call_real_envido"
  | "call_falta_envido"
  | "call_truco"
  | "call_retruco"
  | "call_vale_cuatro"
  | "accept_call"
  | "reject_call"
  | "fold";

export interface RadialCallOption {
  readonly id: RadialCallId;
  readonly label: string;
  readonly shortcut?: string;
  readonly tone?: "gold" | "emerald" | "crimson";
}

export type RadialActionSelection =
  | { readonly kind: "CALL"; readonly callId: RadialCallId }
  | { readonly kind: "SIGNAL"; readonly signal: SignalType }
  | { readonly kind: "EMOTE"; readonly emote: PublicEmoteType };

export interface RadialActionMenuProps {
  /** Enabled Truco / Envido / Response calls for the current turn state. */
  availableCalls?: readonly RadialCallOption[];
  /** Whether the player can currently fold ("Al Mazo"). */
  canFold?: boolean;
  /** Whether 2v2 teammate signals are enabled in this match. */
  canSendSignals?: boolean;
  /** Whether a call response (Quiero / No Quiero) is currently awaited. */
  isResponding?: boolean;
  /** Whether a network action is currently in-flight. */
  isDisabled?: boolean;
  /** Dispatched whenever the player triggers a Call, Signal, or Emote. */
  onSelectAction?: (selection: RadialActionSelection) => void;
  /** Unread count badge for the bottom-left Bitácora pill. */
  unreadLogsCount?: number;
  /** Callback when clicking the bottom-left Bitácora pill. */
  onToggleLog?: () => void;
  /** Mock mode flag: renders without requiring a live game store. */
  showWhenIdle?: boolean;
}

export const MOCK_RADIAL_CALLS: readonly RadialCallOption[] = [
  { id: "call_envido", label: "Envido", shortcut: "E", tone: "emerald" },
  { id: "call_real_envido", label: "Real Env.", tone: "emerald" },
  { id: "call_falta_envido", label: "Falta Env.", tone: "emerald" },
  { id: "call_truco", label: "Truco", shortcut: "T", tone: "gold" }
];

const SENA_OPTIONS: ReadonlyArray<{
  signal: SignalType;
  label: string;
  meaning: string;
}> = [
  { signal: SignalType.EYEBROWS, label: "Cejas", meaning: "Ancho / Buena" },
  { signal: SignalType.WINK, label: "Guiño", meaning: "7 Bravo" },
  { signal: SignalType.MOUTH_RIGHT, label: "Mueca Der", meaning: "3" },
  { signal: SignalType.KISS, label: "Beso", meaning: "2" },
  { signal: SignalType.MOUTH_LEFT, label: "Mueca Izq", meaning: "Nada" }
];

const GESTO_OPTIONS: ReadonlyArray<{
  emote: PublicEmoteType;
  label: string;
  meaning: string;
}> = [
  { emote: PublicEmoteType.LAUGH, label: "Risa", meaning: "Burla" },
  { emote: PublicEmoteType.TABLE_SLAM, label: "Golpe", meaning: "Mesa" },
  { emote: PublicEmoteType.IRONIC_APPLAUSE, label: "Aplauso", meaning: "Irónico" },
  { emote: PublicEmoteType.RAISE_GLASS, label: "Brindis", meaning: "Salud" },
  { emote: PublicEmoteType.TIP_HAT, label: "Sombrero", meaning: "Respeto" }
];

const SVG_SIZE = 264;
const ORIGIN = 264; // Bottom-right vertex (cx = 264, cy = 264)

export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number
): { x: number; y: number } {
  const rad = (angleInDegrees * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(3)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(3))
  };
}

/** Pure helper returning an SVG arc command between startAngle and endAngle (degrees). */
export function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  const sweepFlag = endAngle >= startAngle ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
}

/** Pure helper returning a closed annular SVG wedge `<path>` between innerR and outerR. */
export function describeSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;

  if (innerR <= 0) {
    return [
      `M ${cx} ${cy}`,
      `L ${outerStart.x} ${outerStart.y}`,
      `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
      "Z"
    ].join(" ");
  }

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${innerStart.x} ${innerStart.y}`,
    "Z"
  ].join(" ");
}

function LogButton({ onToggleLog, unreadLogsCount = 0 }: Pick<RadialActionMenuProps, "onToggleLog" | "unreadLogsCount">) {
  if (!onToggleLog) return null;
  return (
    <button
      type="button"
      onClick={onToggleLog}
      className="fixed bottom-4 left-4 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#140e0a]/90 backdrop-blur-md border border-[#C8A96A]/45 hover:border-[#C8A96A] text-[#f3e6cc] text-xs font-mono shadow-xl transition active:scale-95 pointer-events-auto"
      title="Abrir Bitácora y Chat"
    >
      <MessageSquare className="w-3.5 h-3.5 text-[#C8A96A]" />
      <span className="uppercase tracking-wider font-semibold">Bitácora</span>
      {unreadLogsCount > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-[#0f3b28] border border-[#C8A96A]/60 text-[10px] font-bold text-emerald-200 leading-none">
          {unreadLogsCount > 9 ? "9+" : unreadLogsCount}
        </span>
      )}
    </button>
  );
}

export const RadialActionMenu: React.FC<RadialActionMenuProps> = ({
  availableCalls = MOCK_RADIAL_CALLS,
  canFold = true,
  canSendSignals = true,
  isResponding = false,
  isDisabled = false,
  onSelectAction,
  unreadLogsCount = 0,
  onToggleLog
}) => {
  const [menuState, setMenuState] = useState<RadialMenuState>("CLOSED");
  const keybindings = useCustomKeybindings();
  const [hoveredSector, setHoveredSector] = useState<string | null>(null);
  const [foldArmed, setFoldArmed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const dims = useMemo(
    () =>
      isMobile
        ? { svgSize: 204, origin: 204, coreR: 62, r1In: 66, r1Out: 126, r2In: 130, r2Out: 192 }
        : { svgSize: 264, origin: 264, coreR: 76, r1In: 82, r1Out: 156, r2In: 162, r2Out: 242 },
    [isMobile]
  );

  const svgRef = useRef<SVGSVGElement>(null);
  const foldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedOnPointerDownRef = useRef(false);

  const closeMenu = useCallback(() => {
    setMenuState("CLOSED");
    setHoveredSector(null);
    setFoldArmed(false);
    setIsDragging(false);
  }, []);

  const triggerAction = useCallback(
    (selection: RadialActionSelection) => {
      if (isDisabled) return;
      onSelectAction?.(selection);
      closeMenu();
    },
    [isDisabled, onSelectAction, closeMenu]
  );

  // Arm fold for 2.2s on first click to avoid accidental folds
  const handleFoldTap = useCallback(() => {
    if (!canFold || isDisabled) return;
    if (!foldArmed) {
      setFoldArmed(true);
      if (foldTimerRef.current) clearTimeout(foldTimerRef.current);
      foldTimerRef.current = setTimeout(() => setFoldArmed(false), 2200);
      return;
    }
    if (foldTimerRef.current) clearTimeout(foldTimerRef.current);
    triggerAction({ kind: "CALL", callId: "fold" });
  }, [canFold, isDisabled, foldArmed, triggerAction]);

  useEffect(() => {
    return () => {
      if (foldTimerRef.current) clearTimeout(foldTimerRef.current);
    };
  }, []);

  // Close when clicking/tapping outside the SVG
  useEffect(() => {
    if (menuState === "CLOSED") return;
    const handleOutside = (e: PointerEvent) => {
      if (svgRef.current && !svgRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [menuState, closeMenu]);

  // Global keyboard shortcuts ([E], [T], [M], [Q], [G], Space/Y, N, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        document.activeElement instanceof HTMLSelectElement ||
        (document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "escape" && menuState !== "CLOSED") {
        e.preventDefault();
        closeMenu();
        return;
      }

      if (isDisabled) return;

      if (isResponding) {
        const accept = availableCalls.find((c) => c.id === "accept_call");
        const reject = availableCalls.find((c) => c.id === "reject_call");
        if ((e.code === "Space" || key === "y") && accept) {
          e.preventDefault();
          triggerAction({ kind: "CALL", callId: "accept_call" });
          return;
        }
        if (key === "n" && reject) {
          e.preventDefault();
          triggerAction({ kind: "CALL", callId: "reject_call" });
          return;
        }
      }

      if (key === keybindings.envido) {
        const envido = availableCalls.find((c) => c.id === "call_envido");
        if (envido) {
          e.preventDefault();
          triggerAction({ kind: "CALL", callId: "call_envido" });
        }
      } else if (key === keybindings.truco) {
        const truco =
          availableCalls.find((c) => c.id === "call_truco") ??
          availableCalls.find((c) => c.id === "call_retruco") ??
          availableCalls.find((c) => c.id === "call_vale_cuatro");
        if (truco) {
          e.preventDefault();
          triggerAction({ kind: "CALL", callId: truco.id });
        }
      } else if (key === keybindings.fold && canFold) {
        e.preventDefault();
        triggerAction({ kind: "CALL", callId: "fold" });
      } else if (key === keybindings.signals && canSendSignals) {
        e.preventDefault();
        setMenuState((prev) => (prev === "SENAS" ? "CLOSED" : "SENAS"));
      } else if (key === keybindings.emotes) {
        e.preventDefault();
        setMenuState((prev) => (prev === "GESTOS" ? "CLOSED" : "GESTOS"));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    menuState,
    isDisabled,
    isResponding,
    availableCalls,
    canFold,
    canSendSignals,
    keybindings,
    closeMenu,
    triggerAction
  ]);

  // Release drag outside or on SVG
  useEffect(() => {
    if (!isDragging) return;
    const stopDrag = () => setIsDragging(false);
    window.addEventListener("pointerup", stopDrag);
    return () => window.removeEventListener("pointerup", stopDrag);
  }, [isDragging]);

  // Ring 1: 4 equal sectors from 180° to 270° (22.5° each, 1° gap for crisp border separation)
  const ring1Items = useMemo(
    () => [
      {
        id: "CANTAR" as const,
        label: "Cantar",
        shortcut: undefined,
        enabled: availableCalls.length > 0,
        start: 180.5,
        end: 202.0
      },
      {
        id: "SENAS" as const,
        label: "Señas",
        shortcut: keybindings.signals.toUpperCase(),
        enabled: canSendSignals,
        start: 203.0,
        end: 224.5
      },
      {
        id: "GESTOS" as const,
        label: "Gestos",
        shortcut: keybindings.emotes.toUpperCase(),
        enabled: true,
        start: 225.5,
        end: 247.0
      },
      {
        id: "MAZO" as const,
        label: foldArmed ? "¿Seguro?" : "Al Mazo",
        shortcut: keybindings.fold.toUpperCase(),
        enabled: canFold,
        start: 248.0,
        end: 269.5
      }
    ],
    [availableCalls.length, canSendSignals, canFold, foldArmed, keybindings]
  );

  // Ring 2: dynamic sub-options from 180° to 270°
  const ring2Sectors = useMemo(() => {
    const items: Array<{
      key: string;
      label: string;
      subLabel?: string;
      tone?: "gold" | "emerald" | "crimson";
      onActivate: () => void;
    }> = [];

    if (menuState === "CANTAR") {
      availableCalls.forEach((c) => {
        items.push({
          key: c.id,
          label: c.label,
          subLabel: c.shortcut ? `[${c.shortcut}]` : undefined,
          tone: c.tone ?? "gold",
          onActivate: () => triggerAction({ kind: "CALL", callId: c.id })
        });
      });
    } else if (menuState === "SENAS") {
      SENA_OPTIONS.forEach((s) => {
        items.push({
          key: s.signal,
          label: s.label,
          subLabel: s.meaning,
          tone: "gold",
          onActivate: () => triggerAction({ kind: "SIGNAL", signal: s.signal })
        });
      });
    } else if (menuState === "GESTOS") {
      GESTO_OPTIONS.forEach((g) => {
        items.push({
          key: g.emote,
          label: g.label,
          subLabel: g.meaning,
          tone: "gold",
          onActivate: () => triggerAction({ kind: "EMOTE", emote: g.emote })
        });
      });
    }

    if (items.length === 0) return [];
    const span = 90 / items.length;
    const midR2 = (dims.r2In + dims.r2Out) / 2;
    return items.map((item, idx) => {
      const start = 180 + idx * span + 0.6;
      const end = 180 + (idx + 1) * span - 0.6;
      const mid = (start + end) / 2;
      const textPos = polarToCartesian(dims.origin, dims.origin, midR2, mid);
      return { ...item, start, end, textPos };
    });
  }, [menuState, availableCalls, triggerAction, dims]);

  const isOpen = menuState !== "CLOSED";
  const acceptOption = isResponding
    ? availableCalls.find((c) => c.id === "accept_call")
    : undefined;
  const rejectOption = isResponding
    ? availableCalls.find((c) => c.id === "reject_call")
    : undefined;

  return (
    <>
      <LogButton onToggleLog={onToggleLog} unreadLogsCount={unreadLogsCount} />

      {/* Quick Response Pills when Rival challenges (Quiero / No Quiero) */}
      {isResponding && (acceptOption || rejectOption) && (
        <div className="fixed bottom-24 right-4 z-40 flex items-center gap-2 pointer-events-auto">
          {acceptOption && (
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => triggerAction({ kind: "CALL", callId: "accept_call" })}
              className="px-3.5 py-2 rounded-full bg-[#0f3b28]/95 hover:bg-[#165439] backdrop-blur-md border border-emerald-400/60 text-emerald-100 text-xs font-black uppercase tracking-wider shadow-lg transition active:scale-95"
            >
              ¡Quiero! <span className="font-mono text-[10px] opacity-75">[Espacio]</span>
            </button>
          )}
          {rejectOption && (
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => triggerAction({ kind: "CALL", callId: "reject_call" })}
              className="px-3.5 py-2 rounded-full bg-[#4f1219]/95 hover:bg-[#6b1a23] backdrop-blur-md border border-rose-400/60 text-rose-100 text-xs font-black uppercase tracking-wider shadow-lg transition active:scale-95"
            >
              No Quiero <span className="font-mono text-[10px] opacity-75">[N]</span>
            </button>
          )}
        </div>
      )}

      {/* Concentric Quarter-Circle SVG Radial Menu anchored at bottom-right */}
      <div className="fixed bottom-0 right-0 z-40 pointer-events-none select-none">
        <svg
          ref={svgRef}
          width={dims.svgSize}
          height={dims.svgSize}
          viewBox={`0 0 ${dims.svgSize} ${dims.svgSize}`}
          className="overflow-visible pointer-events-none"
          aria-label="Menú radial de acciones del Truco"
        >
          {/* Ring 2: Dynamic Sub-Options (r = 162..242) */}
          <g
            style={{
              transformOrigin: "100% 100%",
              transform: ring2Sectors.length > 0 ? "scale(1)" : "scale(0.84)",
              opacity: ring2Sectors.length > 0 ? 1 : 0,
              transition: "transform 170ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 140ms ease"
            }}
            className={ring2Sectors.length > 0 ? "pointer-events-auto" : "pointer-events-none"}
          >
            {ring2Sectors.map((sec) => {
              const isHover = hoveredSector === `r2_${sec.key}`;
              const fill = isHover
                ? sec.tone === "emerald"
                  ? "rgba(18, 78, 51, 0.96)"
                  : sec.tone === "crimson"
                  ? "rgba(127, 29, 29, 0.96)"
                  : "rgba(56, 36, 18, 0.96)"
                : "rgba(20, 14, 10, 0.95)";

              return (
                <g
                  key={sec.key}
                  className="cursor-pointer"
                  onPointerEnter={() => setHoveredSector(`r2_${sec.key}`)}
                  onPointerLeave={() => setHoveredSector(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    sec.onActivate();
                  }}
                  onPointerUp={(e) => {
                    if (isDragging) {
                      e.stopPropagation();
                      sec.onActivate();
                    }
                  }}
                >
                  <path
                    d={describeSector(dims.origin, dims.origin, dims.r2In, dims.r2Out, sec.start, sec.end)}
                    fill={fill}
                    stroke={isHover ? "#f5d061" : "#C8A96A"}
                    strokeWidth={isHover ? 1.6 : 1}
                  />
                  <text
                    x={sec.textPos.x}
                    y={sec.textPos.y - (sec.subLabel ? 3 : 0)}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#f3e6cc"
                    fontSize={isMobile ? "8.5" : "10"}
                    fontWeight="700"
                    className="pointer-events-none select-none"
                  >
                    {sec.label}
                  </text>
                  {sec.subLabel && (
                    <text
                      x={sec.textPos.x}
                      y={sec.textPos.y + 9}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#C8A96A"
                      fontSize="7.5"
                      fontFamily="monospace"
                      className="pointer-events-none select-none"
                    >
                      {sec.subLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Ring 1: 4 Master Categories (r = 82..156) */}
          <g
            style={{
              transformOrigin: "100% 100%",
              transform: isOpen ? "scale(1)" : "scale(0.8)",
              opacity: isOpen ? 1 : 0,
              transition: "transform 160ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 130ms ease"
            }}
            className={isOpen ? "pointer-events-auto" : "pointer-events-none"}
          >
            {ring1Items.map((item) => {
              const mid = (item.start + item.end) / 2;
              const labelPos = polarToCartesian(dims.origin, dims.origin, (dims.r1In + dims.r1Out) / 2, mid);
              const isActiveTab = menuState === item.id;
              const isHover = hoveredSector === `r1_${item.id}`;
              const isFoldWarn = item.id === "MAZO" && foldArmed;

              const fill = isFoldWarn
                ? "rgba(153, 27, 27, 0.95)"
                : isActiveTab
                ? "rgba(56, 36, 18, 0.96)"
                : isHover
                ? "rgba(38, 25, 14, 0.95)"
                : "rgba(20, 14, 10, 0.90)";

              const handleEnter = () => {
                setHoveredSector(`r1_${item.id}`);
                if (isDragging && item.enabled && item.id !== "MAZO") {
                  setMenuState(item.id);
                }
              };

              const handleSelect = () => {
                if (!item.enabled) return;
                if (item.id === "MAZO") {
                  handleFoldTap();
                } else {
                  setMenuState((prev) => (prev === item.id ? "ROOT" : item.id));
                }
              };

              return (
                <g
                  key={item.id}
                  className={item.enabled ? "cursor-pointer" : "opacity-45 cursor-not-allowed"}
                  onPointerEnter={handleEnter}
                  onPointerLeave={() => setHoveredSector(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect();
                  }}
                  onPointerUp={(e) => {
                    if (isDragging && item.id === "MAZO" && item.enabled) {
                      e.stopPropagation();
                      handleFoldTap();
                    }
                  }}
                >
                  <path
                    d={describeSector(dims.origin, dims.origin, dims.r1In, dims.r1Out, item.start, item.end)}
                    fill={fill}
                    stroke={isFoldWarn ? "#f87171" : isActiveTab || isHover ? "#f5d061" : "#C8A96A"}
                    strokeWidth={isActiveTab || isHover ? 1.6 : 1}
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y - (item.shortcut ? 4 : 0)}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isFoldWarn ? "#fecaca" : "#f3e6cc"}
                    fontSize={isMobile ? "8.5" : "10"}
                    fontWeight="700"
                    className="pointer-events-none select-none"
                  >
                    {item.label}
                  </text>
                  {item.shortcut && (
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 8}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#C8A96A"
                      fontSize="7.5"
                      fontFamily="monospace"
                      className="pointer-events-none select-none"
                    >
                      [{item.shortcut}]
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Core Button (r = 0..76): Always visible quarter-circle */}
          <g
            role="button"
            tabIndex={0}
            aria-label={isOpen ? "Cerrar menú de acciones" : "Abrir menú de acciones"}
            className="pointer-events-auto cursor-pointer outline-none"
            onPointerDown={(e) => {
              e.stopPropagation();
              setIsDragging(true);
              if (menuState === "CLOSED") {
                openedOnPointerDownRef.current = true;
                setMenuState("ROOT");
              } else {
                openedOnPointerDownRef.current = false;
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (openedOnPointerDownRef.current) {
                openedOnPointerDownRef.current = false;
                return;
              }
              setMenuState((prev) => (prev === "CLOSED" ? "ROOT" : "CLOSED"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setMenuState((prev) => (prev === "CLOSED" ? "ROOT" : "CLOSED"));
              }
            }}
          >
            <path
              d={describeSector(dims.origin, dims.origin, 0, dims.coreR, 180, 270)}
              fill={isOpen ? "rgba(38, 24, 14, 0.96)" : "rgba(15, 59, 40, 0.94)"}
              stroke="#C8A96A"
              strokeWidth={1.6}
            />
            <foreignObject
              x={dims.origin - (isMobile ? 50 : 62)}
              y={dims.origin - (isMobile ? 48 : 58)}
              width={isMobile ? 46 : 56}
              height={isMobile ? 44 : 52}
              className="pointer-events-none"
            >
              <div className="w-full h-full flex flex-col items-center justify-center text-[#f3e6cc] pointer-events-none">
                {isOpen ? (
                  <X className="w-5 h-5 text-[#C8A96A]" />
                ) : (
                  <Spade className="w-5 h-5 text-[#C8A96A]" />
                )}
                <span className="text-[9px] font-mono font-bold tracking-widest uppercase mt-0.5">
                  {isOpen ? "CERRAR" : "JUGAR"}
                </span>
              </div>
            </foreignObject>
          </g>
        </svg>
      </div>
    </>
  );
};

/** Live connected wrapper wired to useGameStore and socketClient. */
export const ConnectedRadialActionMenu: React.FC = () => {
  const isSpectator = useGameStore((s) => Boolean(s.spectatorSession));
  const gameState = useGameStore((s) => s.gameState);
  const pendingActionId = useGameStore((s) => s.pendingActionId);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const setChatOpen = useGameStore((s) => s.setChatOpen);
  const chatMessages = useGameStore((s) => s.chatMessages);

  const [submitting, setSubmitting] = useState(false);
  const keybindings = useCustomKeybindings();

  const actions = gameState?.availableActions;
  const isResponding = Boolean(actions && (actions.canAcceptCall || actions.canRejectCall));
  const is2v2 = (gameState?.players.length ?? 0) > 2 || gameState?.config?.mode === "2V2";

  const availableCalls = useMemo<RadialCallOption[]>(() => {
    if (!actions) return [];
    const envidoKey = keybindings.envido.toUpperCase();
    const trucoKey = keybindings.truco.toUpperCase();
    const list: RadialCallOption[] = [];
    if (actions.canCallEnvido) {
      list.push({ id: "call_envido", label: "Envido", shortcut: envidoKey, tone: "emerald" });
    }
    if (actions.canCallRealEnvido) {
      list.push({ id: "call_real_envido", label: "Real Env.", tone: "emerald" });
    }
    if (actions.canCallFaltaEnvido) {
      list.push({ id: "call_falta_envido", label: "Falta Env.", tone: "emerald" });
    }
    if (actions.canCallTruco) {
      list.push({ id: "call_truco", label: "Truco", shortcut: trucoKey, tone: "gold" });
    }
    if (actions.canCallRetruco) {
      list.push({ id: "call_retruco", label: "Retruco", shortcut: trucoKey, tone: "gold" });
    }
    if (actions.canCallValeCuatro) {
      list.push({ id: "call_vale_cuatro", label: "Vale 4", shortcut: trucoKey, tone: "gold" });
    }
    if (actions.canAcceptCall) {
      list.push({ id: "accept_call", label: "Quiero", shortcut: "Esp", tone: "emerald" });
    }
    if (actions.canRejectCall) {
      list.push({ id: "reject_call", label: "No Quiero", shortcut: "N", tone: "crimson" });
    }
    return list;
  }, [actions, keybindings]);

  const handleSelectAction = useCallback(
    (selection: RadialActionSelection) => {
      if (selection.kind === "CALL") {
        if (pendingActionId !== null || submitting) return;
        setSubmitting(true);
        void socketClient.sendAction(selection.callId).finally(() => setSubmitting(false));
      } else if (selection.kind === "SIGNAL") {
        socketClient.sendSignal(selection.signal);
      } else if (selection.kind === "EMOTE") {
        socketClient.sendEmote(selection.emote);
      }
    },
    [pendingActionId, submitting]
  );

  if (!gameState || gameState.phase !== "PLAYING_HAND") {
    return null;
  }

  const logProps = {
    unreadLogsCount: isChatOpen ? 0 : chatMessages.length,
    onToggleLog: () => setChatOpen(!isChatOpen)
  };
  if (isSpectator) return <LogButton {...logProps} />;

  return (
    <RadialActionMenu
      availableCalls={availableCalls}
      canFold={Boolean(actions?.canFold)}
      canSendSignals={is2v2}
      isResponding={isResponding}
      isDisabled={pendingActionId !== null || submitting}
      onSelectAction={handleSelectAction}
      {...logProps}
    />
  );
};
