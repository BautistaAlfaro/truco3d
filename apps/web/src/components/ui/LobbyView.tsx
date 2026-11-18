"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { checkedAttrs, announce } from "@ui-sdk/core";
import { BotSkillTier, PublicRoomSummary } from "@liars-truco/shared";
import {
  Award,
  Bot,
  Check,
  Copy,
  DoorOpen,
  KeyRound,
  MessageCircle,
  Play,
  PlusCircle,
  RefreshCw,
  Settings,
  Share2,
  Swords,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  ArrowLeft,
  X
} from "lucide-react";
import { clearPersistedSession, socketClient } from "../../network/socket-client";
import { trackEvent } from "../../lib/analytics";
import { useGameStore } from "../../store/game-store";
import { CHARACTER_REGISTRY } from "../../config/character-registry";

type LandingPanel = "MAIN" | "CREATE" | "JOIN";
type GuideModalId = "REGLAS" | "VALOR" | "SENAS" | "ENVIDO" | null;

const GUIDE_NOTEBOOK_CONTENT: Record<
  Exclude<GuideModalId, null>,
  { title: string; href: string; bullets: readonly string[] }
> = {
  REGLAS: {
    title: "Reglas del Truco Argentino",
    href: "/reglas-truco-argentino",
    bullets: [
      "Se juega al mejor de 3 bazas con 3 cartas por jugador (baraja española de 40 naipes).",
      "Parda en 1ª baza: define la 2ª. Parda en 2ª o 3ª: gana quien ganó la 1ª.",
      "Truco (2 pts), Retruco (3 pts), Vale Cuatro (4 pts) y Envido en la 1ª baza."
    ]
  },
  VALOR: {
    title: "Jerarquía Oficial de Cartas",
    href: "/jerarquia-cartas-truco",
    bullets: [
      "Bravas: 1 de Espada > 1 de Basto > 7 de Espada > 7 de Oro.",
      "Altas: Todos los 3 > Todos los 2 > 1 de Copa / 1 de Oro (falsos).",
      "Negras y bajas: 12 > 11 > 10 > 7 Copa/Basto > 6 > 5 > 4."
    ]
  },
  SENAS: {
    title: "Señas Oficiales de 2v2",
    href: "/senas-del-truco",
    bullets: [
      "Cejas arriba: Ancho de Espada / Basto (o carta brava).",
      "Guiño de ojo: 7 Bravo (Espada u Oro).",
      "Mueca derecha: 3 · Beso: 2 · Mueca izquierda: Nada / Paso."
    ]
  },
  ENVIDO: {
    title: "Cómo Calcular el Envido",
    href: "/calculadora-envido",
    bullets: [
      "Dos cartas del mismo palo suman 20 + sus valores nominales (10, 11 y 12 valen 0).",
      "El puntaje máximo posible es 33 (ej: 7 + 6 del mismo palo + 20).",
      "Sin dos cartas del mismo palo, vale la carta más alta (de 0 a 7)."
    ]
  }
};

export const LobbyView: React.FC = () => {
  const connected = useGameStore((s) => s.connected);
  const latencyMs = useGameStore((s) => s.latencyMs);
  const roomCode = useGameStore((s) => s.roomCode);
  const lobbyInfo = useGameStore((s) => s.lobbyInfo);
  const playerId = useGameStore((s) => s.playerId);
  const lastError = useGameStore((s) => s.lastError);
  const setLastError = useGameStore((s) => s.setLastError);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setCharacterModalOpen = useGameStore((s) => s.setCharacterModalOpen);
  const setLobbyCameraFocus = useGameStore((s) => s.setLobbyCameraFocus);
  const previewCharacterId = useGameStore((s) => s.previewCharacterId);
  const setPreviewCharacterId = useGameStore((s) => s.setPreviewCharacterId);
  const resetGame = useGameStore((s) => s.resetGame);

  const [landingPanel, setLandingPanel] = useState<LandingPanel>("MAIN");
  const [activeGuideModal, setActiveGuideModal] = useState<GuideModalId>(null);
  const [copiedQuickTableLink, setCopiedQuickTableLink] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [targetCode, setTargetCode] = useState("");
  const [targetScore, setTargetScore] = useState<15 | 30>(15);
  const [mode, setMode] = useState<"1V1" | "2V2">("1V1");
  const [botTier, setBotTier] = useState<BotSkillTier | "RANDOM">("RANDOM");
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showOpenTables, setShowOpenTables] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!roomCode) {
      trackEvent("landing_view", { path: window.location.pathname });
    }
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    if (roomParam && !roomCode) {
      const cleaned = roomParam.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      if (cleaned) {
        setTargetCode(cleaned);
        setLandingPanel("JOIN");
      }
    }
  }, [roomCode]);

  const resolvedName = () => displayName.trim() || "Jugador";

  const handlePracticeBot = async (botMode: "1V1" | "2V2") => {
    if (loading) return;
    trackEvent("click_play", { mode: botMode, type: "bot" });
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.createRoomWithBot(resolvedName(), targetScore, botMode, botTier);
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (
    nextMode: "1V1" | "2V2" = mode,
    nextScore: 15 | 30 = targetScore
  ) => {
    if (loading) return;
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.createRoom(resolvedName(), nextScore, nextMode);
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (loading || !targetCode.trim()) return;
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.joinRoom(targetCode.trim().toUpperCase(), resolvedName());
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  const handleCopyRoomCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard?.writeText(roomCode);
      setCopiedCode(true);
      announce(`Código de sala ${roomCode} copiado`, { priority: "polite" });
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const buildInviteUrl = () => {
    if (typeof window === "undefined" || !roomCode) return "";
    return `${window.location.origin}/jugar?room=${encodeURIComponent(roomCode)}`;
  };

  const handleCopyInviteLink = async () => {
    const url = buildInviteUrl();
    if (!url) return;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedLink(true);
      trackEvent("room_shared", { method: "link", mode: lobbyInfo?.config.mode || "1V1" });
      announce("Enlace de invitación copiado", { priority: "polite" });
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleShareWhatsApp = () => {
    const url = buildInviteUrl();
    if (!url || !roomCode) return;
    trackEvent("room_shared", { method: "whatsapp", mode: lobbyInfo?.config.mode || "1V1" });
    const msg = `¡Venite a jugar al Truco 3D en la pulpería! Entrá a mi mesa (${roomCode}): ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleLeaveLobby = () => {
    trackEvent("match_abandoned", {
      mode: lobbyInfo?.config.mode || "1V1",
      stage: "lobby"
    });
    clearPersistedSession();
    socketClient.disconnect();
    resetGame();
    socketClient.connect();
    setLandingPanel("MAIN");
  };

  const handleRefreshPublicRooms = async () => {
    setLoadingRooms(true);
    try {
      const rooms = await socketClient.listPublicRooms();
      setPublicRooms(rooms);
    } catch {
      // Error surfaced via store or silent fallback
    } finally {
      setLoadingRooms(false);
    }
  };

  const handleQuickMatch = async () => {
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.quickMatch(resolvedName(), targetScore, mode);
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  const handleJoinPublicRoom = async (code: string) => {
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.joinRoom(code, resolvedName());
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  const handleReconfigureSoloRoom = async (
    nextMode: "1V1" | "2V2",
    nextScore: 15 | 30
  ) => {
    if (loading || !lobbyInfo || lobbyInfo.players.length > 1) return;
    const hostName =
      lobbyInfo.players.find((p) => p.id === playerId)?.displayName || resolvedName();
    setMode(nextMode);
    setTargetScore(nextScore);
    setLoading(true);
    setLastError(null);
    try {
      socketClient.disconnect();
      socketClient.connect();
      await socketClient.createRoom(hostName, nextScore, nextMode);
    } catch {
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get("sala") || params.get("room");
    if (codeParam && codeParam.trim()) {
      setTargetCode(codeParam.trim().toUpperCase().slice(0, 8));
      setLandingPanel("JOIN");
    }
  }, []);

  const handleCopyQuickTableLink = async () => {
    if (typeof window === "undefined") return;
    const url = roomCode
      ? `${window.location.origin}/jugar?sala=${encodeURIComponent(roomCode)}`
      : `${window.location.origin}/jugar`;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedQuickTableLink(true);
      setTimeout(() => setCopiedQuickTableLink(false), 1800);
    } catch {
      setCopiedQuickTableLink(false);
    }
  };

  const renderTopUtilityBar = () => (
    <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-40 flex flex-wrap items-center justify-end gap-3 max-w-[calc(100vw-1.5rem)] pointer-events-auto">
      <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono tracking-wider text-stone-300">
        {connected ? (
          <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 text-[#C8A96A] animate-pulse shrink-0" />
        )}
        <span className="hidden sm:inline">
          {connected
            ? `EN LÍNEA${latencyMs !== null ? ` · ${latencyMs}ms` : ""}`
            : "CONECTANDO..."}
        </span>
      </div>

      <button
        type="button"
        onClick={() => void handleCopyQuickTableLink()}
        className="flex items-center gap-1.5 px-2 py-1 text-stone-300 hover:text-[#f5e6ca] text-xs font-medium transition"
        title="Copiar Link de Mesa (?sala=)"
      >
        {copiedQuickTableLink ? (
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <Share2 className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        )}
        <span className="hidden sm:inline">
          {copiedQuickTableLink ? "¡Copiado!" : "Copiar Link"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setCharacterModalOpen(true)}
        className="flex items-center gap-1.5 px-2 py-1 text-stone-300 hover:text-[#f5e6ca] text-xs font-medium transition"
        title="Elenco: Don Renzo V3"
      >
        <Users className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        <span className="hidden md:inline">Don Renzo</span>
      </button>

      <button
        type="button"
        aria-label="Configuración"
        title="Configuración"
        onClick={() => setSettingsOpen(true)}
        className="flex items-center gap-1.5 px-2 py-1 text-stone-300 hover:text-[#f5e6ca] text-xs font-medium transition"
      >
        <Settings className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        <span className="hidden md:inline">Configuración</span>
      </button>
    </div>
  );

  // MENU screen: waiting room inside a created or joined room
  if (roomCode) {
    if (!lobbyInfo) {
      return (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0e0704]/60 backdrop-blur-sm p-4 select-none">
          {renderTopUtilityBar()}
          <div className="pulperia-panel rounded-2xl p-8 max-w-md w-full text-center">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#c59b4f]">
              Mesa {roomCode}
            </p>
            <h2 className="text-2xl font-serif font-bold text-[#f3e6cc] mt-2">
              Preparando el Paño...
            </h2>
            <p className="text-xs text-[#bfa984] mt-2">
              Sincronizando asientos con la pulpería.
            </p>
            <button
              type="button"
              onClick={handleLeaveLobby}
              className="mt-5 px-4 py-2 rounded-lg border border-[#c59b4f]/40 text-xs text-[#f3e6cc] hover:bg-[#2a1810] transition"
            >
              Cancelar y volver
            </button>
          </div>
        </div>
      );
    }

    const me = lobbyInfo.players.find((p) => p.id === playerId);
    const isReady = me?.ready || false;
    const maxSeats = lobbyInfo.config.mode === "1V1" ? 2 : 4;
    const canEditRules = lobbyInfo.players.length <= 1 && !isReady && !loading;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0e0704]/55 backdrop-blur-[3px] p-4 pt-16 select-none overflow-y-auto">
        {renderTopUtilityBar()}

        <section
          aria-label="Sala de Espera"
          className="pulperia-panel rounded-2xl p-6 sm:p-7 max-w-xl w-full text-[#f3e6cc] my-auto"
        >
          {/* Top Header & Room Code Copy Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#c59b4f]/25">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#c59b4f] font-bold">
                  Sala de Espera
                </span>
                <button
                  type="button"
                  onClick={handleLeaveLobby}
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-[#bfa984] hover:text-[#f3e6cc] px-2 py-0.5 rounded border border-[#c59b4f]/25 hover:border-[#c59b4f]/50 transition"
                >
                  <DoorOpen className="w-3 h-3" />
                  Salir
                </button>
              </div>
              <h2 className="text-2xl font-serif font-black tracking-wide text-[#f3e6cc] mt-1">
                Mesa Clandestina
              </h2>
            </div>

            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={handleCopyRoomCode}
                title="Copiar código de sala"
                className="group flex items-center gap-3 px-4 py-2 rounded-xl pulperia-card-inset hover:border-[#c59b4f]/70 transition text-left"
              >
                <div>
                  <span className="block text-[9px] font-mono uppercase tracking-[0.22em] text-[#bfa984]">
                    Código de Sala
                  </span>
                  <span className="text-xl font-mono font-black tracking-[0.22em] text-[#c59b4f] group-hover:text-[#e3be74]">
                    {roomCode}
                  </span>
                </div>
                <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0f3b28] border border-[#c59b4f]/40 text-[10px] font-mono text-[#f3e6cc]">
                  {copiedCode ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-300" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-[#c59b4f]" />
                      <span>Copiar</span>
                    </>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#120a06]/90 border border-[#c59b4f]/35 hover:border-[#c59b4f] text-[10px] font-mono text-[#f3e6cc] transition"
                >
                  <Share2 className="w-3 h-3 text-[#c59b4f]" />
                  <span>{copiedLink ? "Link copiado" : "Copiar Link"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f3b28] border border-emerald-400/40 hover:brightness-110 text-[10px] font-mono text-emerald-100 transition"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>
          </div>

          {lastError && (
            <div className="mt-4 p-2.5 rounded-xl bg-[#4f1219]/80 border border-[#c23b4b]/60 text-[#f3e6cc] text-xs flex items-center justify-between gap-2">
              <span>{lastError}</span>
              <button
                type="button"
                aria-label="Cerrar error"
                onClick={() => setLastError(null)}
                className="text-[#f3e6cc]/70 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Mode & Points Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5">
            <div className="pulperia-card-inset rounded-xl p-2.5">
              <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#bfa984] mb-1.5">
                Modo de Juego
              </span>
              <div
                role="radiogroup"
                aria-label="Modo de juego en sala"
                className="grid grid-cols-2 gap-1.5"
              >
                {(["1V1", "2V2"] as const).map((m) => {
                  const active = lobbyInfo.config.mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      {...checkedAttrs(active)}
                      disabled={!canEditRules}
                      onClick={() =>
                        handleReconfigureSoloRoom(m, lobbyInfo.config.targetScore)
                      }
                      title={
                        canEditRules
                          ? `Cambiar a ${m === "1V1" ? "1v1" : "2v2"}`
                          : "Regla fijada para la sala"
                      }
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition border ${
                        active
                          ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc] shadow-md"
                          : "bg-[#140b07] border-[#c59b4f]/20 text-[#bfa984] enabled:hover:text-[#f3e6cc] enabled:hover:border-[#c59b4f]/50 disabled:opacity-60"
                      }`}
                    >
                      {m === "1V1" ? "1v1 Mano" : "2v2 Parejas"}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pulperia-card-inset rounded-xl p-2.5">
              <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#bfa984] mb-1.5">
                Meta de Puntos
              </span>
              <div
                role="radiogroup"
                aria-label="Puntos objetivo en sala"
                className="grid grid-cols-2 gap-1.5"
              >
                {([15, 30] as const).map((pts) => {
                  const active = lobbyInfo.config.targetScore === pts;
                  return (
                    <button
                      key={pts}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      {...checkedAttrs(active)}
                      disabled={!canEditRules}
                      onClick={() =>
                        handleReconfigureSoloRoom(lobbyInfo.config.mode, pts)
                      }
                      title={
                        canEditRules
                          ? `Cambiar a ${pts} puntos`
                          : "Regla fijada para la sala"
                      }
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition border ${
                        active
                          ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc] shadow-md"
                          : "bg-[#140b07] border-[#c59b4f]/20 text-[#bfa984] enabled:hover:text-[#f3e6cc] enabled:hover:border-[#c59b4f]/50 disabled:opacity-60"
                      }`}
                    >
                      {pts} Puntos
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Player Seats */}
          <div className="space-y-2.5 mb-6">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.2em] text-[#bfa984]">
              <span>Asientos en la Mesa</span>
              <span className="text-[#c59b4f] font-bold">
                {lobbyInfo.players.length}/{maxSeats} Sentados
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: maxSeats }, (_, seatIndex) => {
                const player = lobbyInfo.players.find((p) => p.seat === seatIndex);
                const isTeamA = seatIndex % 2 === 0;

                if (!player) {
                  return (
                    <div
                      key={`empty-seat-${seatIndex}`}
                      className="p-3.5 rounded-xl border border-dashed border-[#c59b4f]/25 bg-[#120a06]/60 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-xs font-serif italic text-[#bfa984]/80">
                          Silla vacía...
                        </span>
                        <span className="block text-[10px] font-mono text-[#bfa984]/60 mt-0.5">
                          Asiento {seatIndex + 1} · {isTeamA ? "Nosotros" : "Ellos"}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c59b4f]/20 text-[#bfa984]/70">
                        LIBRE
                      </span>
                    </div>
                  );
                }

                const isLocal = player.id === playerId;
                return (
                  <div
                    key={player.id}
                    className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                      player.ready
                        ? "bg-[#0f3b28]/45 border-[#c59b4f]/60"
                        : "pulperia-card-inset"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-label={player.connected ? "Conectado" : "Desconectado"}
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          player.connected
                            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                            : "bg-rose-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif font-bold text-sm text-[#f3e6cc] truncate">
                            {player.displayName}
                          </span>
                          {isLocal && (
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-[#c59b4f]/20 text-[#e3be74] border border-[#c59b4f]/40 shrink-0">
                              Tú
                            </span>
                          )}
                        </div>
                        <span className="block text-[10px] font-mono text-[#bfa984] mt-0.5">
                          Asiento {player.seat + 1} ·{" "}
                          {player.teamId === "team_a" ? "Equipo 1 (Nos)" : "Equipo 2 (Ellos)"}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] px-2.5 py-1 rounded-full font-bold font-mono tracking-wider shrink-0 border ${
                        player.ready
                          ? "bg-[#0f3b28] text-emerald-200 border-[#c59b4f]/60"
                          : "bg-[#26160d] text-[#c59b4f] border-[#c59b4f]/30"
                      }`}
                    >
                      {player.ready ? "LISTO" : "ESPERANDO"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ready / Start CTA */}
          <button
            type="button"
            disabled={loading}
            onClick={() => socketClient.setReady(!isReady)}
            className={`w-full py-3.5 px-5 rounded-xl font-serif font-black tracking-[0.14em] uppercase text-sm transition flex items-center justify-center gap-2 shadow-xl border ${
              isReady
                ? "bg-[#5e1821] hover:bg-[#751f2a] text-[#f3e6cc] border-[#c59b4f]/40"
                : "pulperia-baize-surface hover:brightness-110 text-[#f3e6cc] border-[#c59b4f]"
            }`}
          >
            {isReady ? (
              <>
                <X className="w-4 h-4" />
                <span>Cancelar Listo</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-[#c59b4f]" />
                <span>Listo / Iniciar Partida</span>
              </>
            )}
          </button>
        </section>
      </div>
    );
  }

  // LANDING screen: Borderless right-to-left black fade blending seamlessly into the left edge
  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row lg:items-stretch">
      {renderTopUtilityBar()}

      {/* Main Left Container: black fade from right (transparent) -> left (solid black blend) */}
      <div className="pointer-events-auto w-full lg:w-[460px] min-h-full bg-gradient-to-l from-transparent via-black/75 to-black/95 px-6 sm:px-10 pt-16 lg:pt-10 pb-8 flex flex-col justify-between gap-5 overflow-y-auto pulperia-scroll">
        {/* Clean Minimal Title + Dynamic Espada <-> Basto Sweep Line */}
        <div>
          <div className="inline-block">
            <h1 className="text-4xl sm:text-5xl font-display uppercase tracking-[0.03em] text-[#f5e6ca] drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)] leading-none">
              LIAR&apos;S TRUCO
            </h1>
            <div className="relative w-full h-5 mt-2 flex items-center" aria-hidden="true">
              {/* Base rail matching exact title width */}
              <div className="w-full h-[1.5px] bg-[#C8A96A]/20 rounded-full" />
              {/* Sweeping golden beam */}
              <div className="animate-pulperia-sweep absolute top-1/2 -translate-y-1/2 h-[2.5px] w-12 rounded-full bg-gradient-to-r from-transparent via-[#f5e6ca] to-[#C8A96A] shadow-[0_0_10px_rgba(200,169,106,0.85)]" />
              {/* Left tip: Ancho de Espada */}
              <span
                title="Ancho de Espada"
                className="animate-pulperia-espada absolute -left-0.5 -top-0.5 inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-black/80 border border-[#C8A96A]/50 text-[10px] font-display leading-none text-[#f5e6ca]"
              >
                <span>1</span>
                <span className="text-[#C8A96A]">♠</span>
              </span>
              {/* Right tip: Ancho de Basto */}
              <span
                title="Ancho de Basto"
                className="animate-pulperia-basto absolute -right-0.5 -top-0.5 inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-black/80 border border-emerald-400/50 text-[10px] font-display leading-none text-emerald-200"
              >
                <span>1</span>
                <span className="text-emerald-400">♣</span>
              </span>
            </div>
          </div>
        </div>

        {/* Center Menu Stack: 4 Clear Visual Hierarchy Levels */}
        <div className="space-y-4 max-w-[350px] w-full">
          {lastError && (
            <div className="p-2.5 rounded-lg bg-[#4f1219]/90 border border-[#c23b4b]/60 text-[#f3e6cc] text-xs flex items-center justify-between gap-2">
              <span>{lastError}</span>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setLastError(null)}
                className="text-[#f3e6cc]/75 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {landingPanel === "MAIN" && (
            <div className="space-y-4">
              {/* NIVEL 1: Core Loop — Input Apodo + Botón Sólido Verde Unidos */}
              <div className="rounded-xl overflow-hidden shadow-[0_12px_30px_rgba(0,0,0,0.55)]">
                <label htmlFor="pulperia-alias" className="sr-only">
                  Tu Apodo en la Mesa
                </label>
                <input
                  id="pulperia-alias"
                  type="text"
                  maxLength={20}
                  placeholder="Tu apodo en la mesa..."
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gradient-to-r from-black/80 via-black/55 to-black/30 border-l-2 border-[#C8A96A]/40 rounded-t-xl text-amber-50 placeholder:text-stone-400 text-sm focus:outline-none focus:border-[#C8A96A]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handlePracticeBot(mode)}
                  className="w-full py-3 px-4 bg-gradient-to-r from-[#195439] via-[#113b28]/90 to-[#113b28]/40 hover:from-[#1f6645] hover:via-[#164a32] hover:to-[#164a32]/60 border-l-2 border-emerald-400/70 rounded-b-xl active:scale-[0.99] disabled:opacity-50 text-[#f3e6cc] font-display text-base tracking-[0.08em] uppercase transition flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(25,84,57,0.45)] group"
                >
                  <Play className="w-4 h-4 text-emerald-300 fill-emerald-300/40 group-hover:translate-x-0.5 transition-transform" />
                  <span>JUGAR AHORA</span>
                </button>
              </div>

              {/* NIVEL 2: Configuración de Partida — Segmented Control + Nivel de Bots */}
              <div className="space-y-2">
                <div
                  role="radiogroup"
                  aria-label="Modo de partida"
                  className="grid grid-cols-2 gap-1 bg-gradient-to-r from-black/75 via-black/45 to-transparent rounded-xl p-1"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "1V1"}
                    onMouseEnter={() => setLobbyCameraFocus("TABLE_PROPS")}
                    onMouseLeave={() => setLobbyCameraFocus("DEFAULT")}
                    onClick={() => setMode("1V1")}
                    className={`py-2 px-2.5 rounded-lg font-display text-xs tracking-[0.06em] uppercase transition flex items-center justify-center gap-1.5 ${
                      mode === "1V1"
                        ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent border-l-2 border-[#C8A96A] text-[#f5e6ca] shadow-sm"
                        : "text-stone-400 hover:text-stone-200 hover:bg-gradient-to-r hover:from-white/10 hover:to-transparent"
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>1v1 Clásico</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "2V2"}
                    onMouseEnter={() => setLobbyCameraFocus("CHAIR")}
                    onMouseLeave={() => setLobbyCameraFocus("DEFAULT")}
                    onClick={() => setMode("2V2")}
                    className={`py-2 px-2.5 rounded-lg font-display text-xs tracking-[0.06em] uppercase transition flex items-center justify-center gap-1.5 ${
                      mode === "2V2"
                        ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent border-l-2 border-[#C8A96A] text-[#f5e6ca] shadow-sm"
                        : "text-stone-400 hover:text-stone-200 hover:bg-gradient-to-r hover:from-white/10 hover:to-transparent"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>2v2 Señas</span>
                  </button>
                </div>

                <div className="flex items-center justify-between px-1 text-xs">
                  <label
                    htmlFor="pulperia-bot-tier"
                    className="text-[11px] font-mono text-stone-400"
                  >
                    Nivel de bots:
                  </label>
                  <select
                    id="pulperia-bot-tier"
                    value={botTier}
                    onChange={(e) => setBotTier(e.target.value as BotSkillTier | "RANDOM")}
                    className="bg-transparent text-[11px] font-semibold text-[#e3be74] focus:outline-none cursor-pointer"
                  >
                    <option value="RANDOM" className="bg-[#140e0a]">Aleatorio</option>
                    <option value="NOVATO" className="bg-[#140e0a]">Novato · El Paisano</option>
                    <option value="ASTUTO" className="bg-[#140e0a]">Astuto · El Carpincho</option>
                    <option value="TAIMADO" className="bg-[#140e0a]">Taimado · La Lechuza</option>
                    <option value="LEYENDA" className="bg-[#140e0a]">Leyenda · Don Renzo</option>
                  </select>
                </div>
              </div>

              {/* NIVEL 3: Salas Online — Fade Reverso Izquierda-a-Derecha sin Bordes */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setLastError(null);
                      setLandingPanel("CREATE");
                    }}
                    className="py-2.5 px-3 rounded-lg bg-gradient-to-r from-black/80 via-black/50 to-transparent hover:from-[#C8A96A]/25 hover:via-black/60 hover:to-transparent border-l border-[#C8A96A]/35 hover:border-[#C8A96A]/85 text-[#f3e6cc] font-display text-xs tracking-[0.06em] uppercase transition flex items-center justify-center gap-1.5"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>Crear Sala</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setLastError(null);
                      setLandingPanel("JOIN");
                    }}
                    className="py-2.5 px-3 rounded-lg bg-gradient-to-r from-black/80 via-black/50 to-transparent hover:from-[#C8A96A]/25 hover:via-black/60 hover:to-transparent border-l border-[#C8A96A]/35 hover:border-[#C8A96A]/85 text-[#f3e6cc] font-display text-xs tracking-[0.06em] uppercase transition flex items-center justify-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>Unirse</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    const next = !showOpenTables;
                    setShowOpenTables(next);
                    if (next) void handleRefreshPublicRooms();
                  }}
                  className="w-full py-2.5 px-3 rounded-lg bg-gradient-to-r from-black/80 via-black/50 to-transparent hover:from-[#C8A96A]/25 hover:via-black/60 hover:to-transparent border-l border-[#C8A96A]/35 hover:border-[#C8A96A]/85 text-[#f3e6cc] font-display text-xs tracking-[0.06em] uppercase transition flex items-center justify-center gap-2"
                >
                  <Users className="w-3.5 h-3.5 text-[#C8A96A]" />
                  <span>Explorar Mesas Abiertas</span>
                </button>

                {showOpenTables && (
                  <div className="rounded-xl bg-black/75 border border-[#C8A96A]/25 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#C8A96A]">
                        Mesas en Vivo ({publicRooms.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRefreshPublicRooms()}
                        disabled={loadingRooms}
                        className="text-[10px] font-mono text-stone-400 hover:text-[#f3e6cc] flex items-center gap-1 transition"
                      >
                        <RefreshCw className={`w-3 h-3 ${loadingRooms ? "animate-spin" : ""}`} />
                        <span>Actualizar</span>
                      </button>
                    </div>
                    {publicRooms.length === 0 ? (
                      <p className="text-[11px] text-stone-400 text-center py-2">
                        No hay mesas abiertas ahora. Creá una sala arriba.
                      </p>
                    ) : (
                      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                        {publicRooms.map((r) => (
                          <div
                            key={r.code}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#140e0a]/90 border border-[#C8A96A]/20"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#f3e6cc] truncate">
                                {r.hostDisplayName} · <span className="font-mono text-[#C8A96A]">{r.code}</span>
                              </div>
                              <div className="text-[10px] font-mono text-stone-400">
                                {r.mode} · {r.targetScore} pts · {r.playerCount}/{r.maxPlayers}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={loading || r.playerCount >= r.maxPlayers}
                              onClick={() => void handleJoinPublicRoom(r.code)}
                              className="px-2.5 py-1 rounded bg-[#C8A96A] hover:bg-[#d4af37] text-[#140e0a] text-[10px] font-black uppercase tracking-wider shrink-0 disabled:opacity-40"
                            >
                              Entrar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* NIVEL 4: Personalización & Meta-juego (Ghost / Sutil) */}
              <div className="pt-2 border-t border-[#C8A96A]/15 space-y-2.5">
                {(() => {
                  const activeChar =
                    CHARACTER_REGISTRY.find((c) => c.id === previewCharacterId) ??
                    CHARACTER_REGISTRY[0];
                  return (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-black/75 via-black/40 to-transparent border-l border-[#C8A96A]/25 text-xs">
                      <div className="min-w-0 truncate">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
                          Parroquiano:{" "}
                        </span>
                        <span className="font-display tracking-[0.04em] text-[#f3e6cc]">
                          {activeChar?.name ?? "Don Renzo"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewCharacterId(activeChar?.id ?? "el_zorro");
                          setLobbyCameraFocus("PARROQUIANO");
                          setCharacterModalOpen(true);
                        }}
                        className="text-[11px] font-display tracking-[0.06em] uppercase text-[#C8A96A] hover:text-[#f5e6ca] shrink-0 transition"
                      >
                        Cambiar →
                      </button>
                    </div>
                  );
                })()}

                <div className="flex items-center justify-center gap-6 pt-1 text-xs text-stone-300">
                  <Link
                    href="/torneos"
                    className="inline-flex items-center gap-1.5 font-display tracking-[0.06em] uppercase hover:text-[#C8A96A] transition"
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>Torneos</span>
                  </Link>
                  <span className="text-stone-600">·</span>
                  <Link
                    href="/ranking"
                    className="inline-flex items-center gap-1.5 font-display tracking-[0.06em] uppercase hover:text-[#C8A96A] transition"
                  >
                    <Award className="w-3.5 h-3.5 text-[#C8A96A]" />
                    <span>Ranking</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {landingPanel === "CREATE" && (
            <div className="pulperia-panel rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#c59b4f]/25">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#c59b4f] font-bold">
                  Crear Sala Privada
                </span>
                <button
                  type="button"
                  onClick={() => setLandingPanel("MAIN")}
                  className="inline-flex items-center gap-1 text-xs text-[#bfa984] hover:text-[#f3e6cc]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver
                </button>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-[#bfa984] mb-1.5">
                  Modalidad
                </span>
                <div
                  role="radiogroup"
                  aria-label="Modalidad de sala"
                  className="grid grid-cols-2 gap-2"
                >
                  {(["1V1", "2V2"] as const).map((m) => {
                    const active = mode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        {...checkedAttrs(active)}
                        onClick={() => setMode(m)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                          active
                            ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc]"
                            : "bg-[#120a06] border-[#c59b4f]/25 text-[#bfa984] hover:text-[#f3e6cc]"
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5 text-[#c59b4f]" />
                        <span>{m === "1V1" ? "1v1 Mano a Mano" : "2v2 En Parejas"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-[#bfa984] mb-1.5">
                  Puntos de Partida
                </span>
                <div
                  role="radiogroup"
                  aria-label="Puntos de partida"
                  className="grid grid-cols-2 gap-2"
                >
                  {([15, 30] as const).map((pts) => {
                    const active = targetScore === pts;
                    return (
                      <button
                        key={pts}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        {...checkedAttrs(active)}
                        onClick={() => setTargetScore(pts)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                          active
                            ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc]"
                            : "bg-[#120a06] border-[#c59b4f]/25 text-[#bfa984] hover:text-[#f3e6cc]"
                        }`}
                      >
                        A {pts} Puntos
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleCreateRoom(mode, targetScore)}
                className="w-full py-3 rounded-xl pulperia-baize-surface hover:brightness-110 disabled:opacity-50 text-[#f3e6cc] font-serif font-bold tracking-[0.14em] uppercase text-xs transition"
              >
                {loading ? "Abriendo Mesa..." : "Abrir Sala Multijugador"}
              </button>
            </div>
          )}

          {landingPanel === "JOIN" && (
            <form onSubmit={handleJoinRoom} className="pulperia-panel rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#c59b4f]/25">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#c59b4f] font-bold">
                  Unirse a una Mesa
                </span>
                <button
                  type="button"
                  onClick={() => setLandingPanel("MAIN")}
                  className="inline-flex items-center gap-1 text-xs text-[#bfa984] hover:text-[#f3e6cc]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver
                </button>
              </div>

              <div>
                <label
                  htmlFor="pulperia-room-code"
                  className="block text-[10px] font-mono uppercase tracking-widest text-[#bfa984] mb-1.5"
                >
                  Código de Sala
                </label>
                <input
                  id="pulperia-room-code"
                  type="text"
                  maxLength={8}
                  placeholder="EJ: K7PX2A"
                  value={targetCode}
                  onChange={(e) => setTargetCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#120a06] border border-[#c59b4f]/40 text-[#f3e6cc] placeholder-[#bfa984]/40 font-mono uppercase tracking-[0.25em] text-sm focus:outline-none focus:border-[#c59b4f]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !targetCode.trim()}
                className="w-full py-3 rounded-xl pulperia-baize-surface hover:brightness-110 disabled:opacity-45 text-[#f3e6cc] font-serif font-bold tracking-[0.14em] uppercase text-xs transition"
              >
                {loading ? "Entrando..." : "Sentarse en la Mesa"}
              </button>
            </form>
          )}
        </div>

        {/* Footer Guides (Clean, no extra texts) */}
        <nav aria-label="Guías del Truco Argentino" className="pt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-serif text-stone-400">
          <button
            type="button"
            onClick={() => setActiveGuideModal("REGLAS")}
            className="hover:text-[#C8A96A] underline-offset-4 hover:underline transition"
          >
            Reglas del Truco
          </button>
          <button
            type="button"
            onClick={() => setActiveGuideModal("VALOR")}
            className="hover:text-[#C8A96A] underline-offset-4 hover:underline transition"
          >
            Valor de Cartas
          </button>
          <button
            type="button"
            onClick={() => setActiveGuideModal("SENAS")}
            className="hover:text-[#C8A96A] underline-offset-4 hover:underline transition"
          >
            Señas Oficiales
          </button>
          <button
            type="button"
            onClick={() => setActiveGuideModal("ENVIDO")}
            className="hover:text-[#C8A96A] underline-offset-4 hover:underline transition"
          >
            Calculadora de Envido
          </button>
        </nav>
      </div>

      {/* Pulpería Notebook Guide Modal (LT-117) */}
      {activeGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 pointer-events-auto"
          onClick={() => setActiveGuideModal(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setActiveGuideModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={GUIDE_NOTEBOOK_CONTENT[activeGuideModal].title}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#f5ecd7] text-[#24160d] border-2 border-[#8d603b] p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#8d603b]/30 pb-2">
              <h3 className="text-base font-serif font-black">
                {GUIDE_NOTEBOOK_CONTENT[activeGuideModal].title}
              </h3>
              <button
                type="button"
                aria-label="Cerrar cuaderno"
                onClick={() => setActiveGuideModal(null)}
                className="p-1 rounded hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs leading-relaxed list-disc pl-4">
              {GUIDE_NOTEBOOK_CONTENT[activeGuideModal].bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="pt-2 border-t border-[#8d603b]/25 flex items-center justify-between text-xs">
              <Link
                href={GUIDE_NOTEBOOK_CONTENT[activeGuideModal].href}
                className="font-bold text-[#0f3b28] underline underline-offset-4"
              >
                Abrir guía completa →
              </Link>
              <button
                type="button"
                onClick={() => setActiveGuideModal(null)}
                className="px-3 py-1 rounded-lg bg-[#24160d] text-[#f5ecd7] font-mono text-[11px]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
