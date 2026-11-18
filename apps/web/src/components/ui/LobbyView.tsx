"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { checkedAttrs, announce } from "@ui-sdk/core";
import { BotSkillTier, PublicRoomSummary } from "@liars-truco/shared";
import {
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
  Users,
  Wifi,
  WifiOff,
  ArrowLeft,
  X,
  Zap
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
    <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-40 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-[calc(100vw-1.5rem)] pointer-events-auto">
      <div
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#140e0a]/60 backdrop-blur-md border border-[#C8A96A]/25 hover:border-[#C8A96A]/50 text-[11px] font-mono tracking-wider text-[#f3e6cc] transition shadow-lg"
      >
        {connected ? (
          <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 text-[#C8A96A] animate-pulse shrink-0" />
        )}
        <span className="hidden sm:inline">
          {connected
            ? `SALÓN EN LÍNEA${latencyMs !== null ? ` · ${latencyMs}ms` : ""}`
            : "CONECTANDO..."}
        </span>
        <span className="sm:hidden">
          {connected ? (latencyMs !== null ? `${latencyMs}ms` : "ONLINE") : "..."}
        </span>
      </div>

      <button
        type="button"
        onClick={() => void handleCopyQuickTableLink()}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#140e0a]/60 backdrop-blur-md border border-[#C8A96A]/25 hover:border-[#C8A96A]/50 text-[#e3be74] text-xs font-medium transition shadow-lg"
        title="Copiar Link de Mesa (?sala=)"
      >
        {copiedQuickTableLink ? (
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <Share2 className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        )}
        <span className="hidden sm:inline">
          {copiedQuickTableLink ? "¡Link Copiado!" : "Copiar Link de Mesa"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setCharacterModalOpen(true)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#140e0a]/60 backdrop-blur-md border border-[#C8A96A]/25 hover:border-[#C8A96A]/50 text-[#f3e6cc] text-xs font-medium transition shadow-lg"
        title="Elenco Pulpería Noir: Don Renzo V3"
      >
        <Users className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        <span className="hidden md:inline">Don Renzo V3</span>
      </button>

      <button
        type="button"
        aria-label="Configuración"
        title="Configuración de Audio y Gráficos"
        onClick={() => setSettingsOpen(true)}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#140e0a]/60 backdrop-blur-md border border-[#C8A96A]/25 hover:border-[#C8A96A]/50 text-[#f3e6cc] text-xs font-medium transition shadow-lg"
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

  // LANDING screen: Dark Glassmorphism "Pulpería Noir" over live 3D canvas (Desktop left / Mobile centered)
  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row lg:items-center lg:justify-start px-0 lg:px-8 pt-16 lg:pt-6 pb-8 lg:pb-6">
      {renderTopUtilityBar()}

      {/* Unified Dark Frosted Glass Panel */}
      <div className="pointer-events-auto mx-auto lg:mx-0 w-[92vw] max-w-[440px] max-h-none lg:max-h-[calc(100vh-3rem)] overflow-y-auto pulperia-scroll bg-[#140e0a]/65 backdrop-blur-xl border border-[#C8A96A]/25 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.7),inset_0_1px_0_0_rgba(200,169,106,0.25)] p-5 sm:p-7 flex flex-col gap-4 mb-8 lg:mb-0">
        {/* Top Crest */}
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C8A96A]/10 border border-[#C8A96A]/30 backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.24em] text-[#C8A96A]">
            <span>Pulpería Noir · 3D</span>
          </div>
          <h1 className="mt-3 text-4xl sm:text-5xl font-display uppercase tracking-[0.02em] text-[#f5e6ca] drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] leading-none">
            LIAR&apos;S TRUCO
          </h1>
          <div className="w-24 h-[2px] bg-gradient-to-r from-[#C8A96A] to-transparent my-2.5" />
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            Naipes criollos, señas al compañero y pólvora fría bajo la luz del farol.
          </p>
        </div>

        {/* Center Menu Stack */}
        <div className="space-y-3 w-full">
          {lastError && (
            <div className="p-3 rounded-xl bg-[#4f1219]/90 border border-[#c23b4b]/70 text-[#f3e6cc] text-xs flex items-center justify-between gap-2 shadow-lg">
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

          {/* Player Alias Field */}
          <div>
            <label
              htmlFor="pulperia-alias"
              className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8A96A] mb-1.5"
            >
              Tu Apodo en la Mesa
            </label>
            <input
              id="pulperia-alias"
              type="text"
              maxLength={20}
              placeholder="Ej: Santos Vega"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-[#C8A96A]/25 focus:border-[#C8A96A] focus:ring-1 focus:ring-[#C8A96A]/40 backdrop-blur-md text-amber-50 placeholder:text-stone-500 text-sm focus:outline-none transition"
            />
          </div>

          {landingPanel === "MAIN" && (
            <div className="space-y-2.5">
              {/* Primary JUGAR CTA (Emerald glass) */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handlePracticeBot("1V1")}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#195439]/90 to-[#113b28]/90 hover:from-[#1f6645] hover:to-[#164a32] border border-emerald-400/35 shadow-[0_0_25px_rgba(25,84,57,0.45)] backdrop-blur-md active:scale-[0.99] disabled:opacity-50 text-[#f3e6cc] font-serif font-black text-base tracking-[0.18em] uppercase transition flex items-center justify-between group"
              >
                <span className="flex items-center gap-3">
                  <Play className="w-5 h-5 text-emerald-300 fill-emerald-300/30 group-hover:translate-x-0.5 transition-transform" />
                  <span>JUGAR</span>
                </span>
                <span className="text-[10px] font-mono tracking-widest text-emerald-200/90">
                  DUELO RÁPIDO
                </span>
              </button>

              {/* Practice Bot Modes (Glass-on-glass) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onMouseEnter={() => setLobbyCameraFocus("TABLE_PROPS")}
                  onMouseLeave={() => setLobbyCameraFocus("DEFAULT")}
                  onClick={() => handlePracticeBot("1V1")}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 active:scale-[0.99] disabled:opacity-50 text-left group"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#f3e6cc]">
                    <Bot className="w-4 h-4 text-[#C8A96A] shrink-0" />
                    <span>Práctica 1v1 (Bot)</span>
                  </div>
                  <span className="block text-[10px] text-stone-400 mt-0.5 pl-6">
                    Mano a mano clásico
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onMouseEnter={() => setLobbyCameraFocus("CHAIR")}
                  onMouseLeave={() => setLobbyCameraFocus("DEFAULT")}
                  onClick={() => handlePracticeBot("2V2")}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 active:scale-[0.99] disabled:opacity-50 text-left group"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#f3e6cc]">
                    <Users className="w-4 h-4 text-[#C8A96A] shrink-0" />
                    <span>Mesa 2v2 (Bots + Señas)</span>
                  </div>
                  <span className="block text-[10px] text-stone-400 mt-0.5 pl-6">
                    En parejas con señas
                  </span>
                </button>
              </div>

              {/* Bot Difficulty Tier Selector */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/30 border border-[#C8A96A]/15">
                <label
                  htmlFor="pulperia-bot-tier"
                  className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C8A96A]"
                >
                  Nivel de Bots
                </label>
                <select
                  id="pulperia-bot-tier"
                  value={botTier}
                  onChange={(e) => setBotTier(e.target.value as BotSkillTier | "RANDOM")}
                  className="bg-black/50 border border-[#C8A96A]/25 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-50 focus:outline-none focus:border-[#C8A96A]"
                >
                  <option value="RANDOM">Aleatorio (Sorpresa)</option>
                  <option value="NOVATO">Novato · El Paisano</option>
                  <option value="ASTUTO">Astuto · El Carpincho</option>
                  <option value="TAIMADO">Taimado · La Lechuza</option>
                  <option value="LEYENDA">Leyenda · Don Renzo</option>
                </select>
              </div>

              <div className="border-t border-[#C8A96A]/15 my-1" />

              {/* Multiplayer & Quick Match (Glass-on-glass) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setLastError(null);
                    setLandingPanel("CREATE");
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 text-[#f3e6cc] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-[#C8A96A]" />
                  <span>Crear Sala</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setLastError(null);
                    setLandingPanel("JOIN");
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 text-[#f3e6cc] text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4 text-[#C8A96A]" />
                  <span>Unirse a Sala</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleQuickMatch}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 text-[#f3e6cc] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 text-[#C8A96A]" />
                  <span>Partida Rápida</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    const next = !showOpenTables;
                    setShowOpenTables(next);
                    if (next) void handleRefreshPublicRooms();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 transition-all duration-200 text-[#f3e6cc] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-[#C8A96A]" />
                  <span>Mesas Abiertas</span>
                </button>
              </div>

              {/* Los Parroquianos 3D Showcase Sub-box */}
              <div className="bg-black/30 border border-[#C8A96A]/15 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#C8A96A]">
                  <span>Los Parroquianos (Vista 3D)</span>
                  <button
                    type="button"
                    onClick={() => setLobbyCameraFocus("DEFAULT")}
                    className="text-[9px] text-stone-400 hover:text-[#C8A96A] transition"
                  >
                    Restaurar
                  </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {CHARACTER_REGISTRY.filter((c) => c.hasRealGLB).map((char) => {
                    const active = previewCharacterId === char.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          setPreviewCharacterId(char.id);
                          setLobbyCameraFocus("PARROQUIANO");
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-serif whitespace-nowrap transition-all duration-200 ${
                          active
                            ? "border-[#C8A96A] bg-[#C8A96A]/15 text-[#f3e6cc] font-bold shadow-[0_0_15px_rgba(200,169,106,0.15)]"
                            : "bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border-[#C8A96A]/20 text-stone-300 hover:text-[#f3e6cc]"
                        }`}
                      >
                        {char.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {showOpenTables && (
                <div className="rounded-xl bg-[#120b07]/95 border border-[#c59b4f]/30 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#c59b4f]">
                      Mesas en Vivo ({publicRooms.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRefreshPublicRooms()}
                      disabled={loadingRooms}
                      className="text-[10px] font-mono text-[#bfa984] hover:text-[#f3e6cc] flex items-center gap-1 transition"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingRooms ? "animate-spin" : ""}`} />
                      <span>Actualizar</span>
                    </button>
                  </div>

                  {publicRooms.length === 0 ? (
                    <p className="text-[11px] text-[#bfa984]/80 text-center py-2">
                      No hay mesas abiertas ahora. Creá una o usá Partida Rápida.
                    </p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {publicRooms.map((r) => (
                        <div
                          key={r.code}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#1c110b] border border-[#c59b4f]/20"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f3e6cc] truncate">
                              {r.hostDisplayName} · <span className="font-mono text-[#c59b4f]">{r.code}</span>
                            </div>
                            <div className="text-[10px] font-mono text-[#bfa984]">
                              {r.mode} · {r.targetScore} pts · {r.playerCount}/{r.maxPlayers} jug.
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={loading || r.playerCount >= r.maxPlayers}
                            onClick={() => void handleJoinPublicRoom(r.code)}
                            className="px-2.5 py-1 rounded-md bg-[#c59b4f] hover:bg-[#d4af37] text-[#1a0f0a] text-[10px] font-black uppercase tracking-wider shrink-0 disabled:opacity-40"
                          >
                            Entrar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/torneos"
                  className="py-2 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 text-[#f3e6cc] text-xs font-mono uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <span>Torneos</span>
                </Link>
                <Link
                  href="/ranking"
                  className="py-2 px-3 rounded-xl bg-[#C8A96A]/[0.05] hover:bg-[#C8A96A]/[0.12] border border-[#C8A96A]/20 hover:border-[#C8A96A]/50 text-stone-300 hover:text-[#C8A96A] text-xs font-mono uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <span>Ranking</span>
                </Link>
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

        {/* Footer Guides & Controls Hint (Integrated in Glass Panel) */}
        <div className="pt-2 border-t border-[#C8A96A]/15 space-y-2">
          <nav aria-label="Guías del Truco Argentino" className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-serif text-stone-400">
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
          <div className="text-[10px] font-mono text-stone-500 tracking-wider">
            TRUCO ARGENTINO CANÓNICO · ARRASTRÁ EL NAIPE AL PAÑO PARA JUGAR
          </div>
        </div>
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
