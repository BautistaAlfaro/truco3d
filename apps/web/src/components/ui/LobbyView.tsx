"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { checkedAttrs, announce } from "@ui-sdk/core";
import { BotSkillTier, PublicRoomSummary } from "@liars-truco/shared";
import {
  Award,
  Bot,
  Check,
  Compass,
  Copy,
  DoorOpen,
  KeyRound,
  MessageCircle,
  Pencil,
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
import { filterPublicRooms, PublicRoomFilters } from "../../lib/public-room-filters";
import { PublicRoomFilterControls } from "./PublicRoomFilterControls";
import { useAuth } from "../../hooks/useAuth";
import { useGameStore } from "../../store/game-store";
import { CHARACTER_REGISTRY } from "../../config/character-registry";
import { AuthModal } from "./AuthModal";
import { UserMenu } from "./UserMenu";

const ALIAS_PLACEHOLDER_OPTIONS = [
  "Tu apodo en la mesa...",
  "El Zorro",
  "Escribí tu apodo...",
  "Don Renzo",
  "La Lechuza",
  "Tu nombre criollo..."
] as const;

type LandingPanel = "MAIN" | "CREATE" | "JOIN";
type GuideModalId = "REGLAS" | "VALOR" | "SENAS" | "ENVIDO" | null;

const FOOTER_SEO_MARQUEE_ITEMS: readonly { label: string; href: string }[] = [
  { label: "REGLAS DEL TRUCO", href: "/reglas-del-truco" },
  { label: "VALOR DE LAS CARTAS", href: "/valor-de-las-cartas" },
  { label: "SEÑAS OFICIALES", href: "/senas-del-truco" },
  { label: "CALCULADORA DE ENVIDO", href: "/calculadora-envido" },
  { label: "JERARQUÍA DE NAIPES", href: "/jerarquia-cartas-truco" },
  { label: "TRUCO ARGENTINO", href: "/reglas-truco-argentino" },
  { label: "ANCHO DE ESPADA", href: "/valor-de-las-cartas#ancho-espada" },
  { label: "ANCHO DE BASTO", href: "/valor-de-las-cartas#ancho-basto" },
  { label: "SIETE DE ESPADA", href: "/valor-de-las-cartas#siete-espada" },
  { label: "SIETE DE ORO", href: "/valor-de-las-cartas#siete-oro" },
  { label: "ENVIDO Y REAL ENVIDO", href: "/calcular-envido" },
  { label: "FALTA ENVIDO", href: "/calculadora-envido#falta-envido" },
  { label: "TRUCO RETRUCO VALE CUATRO", href: "/reglas-del-truco#escalada" },
  { label: "REGLAS DE PARDAS", href: "/reglas-truco-argentino#pardas" },
  { label: "SEÑA DE MACHO Y HEMBRA", href: "/senas-del-truco#anchos" },
  { label: "SEÑA DE SIETE BRAVO", href: "/senas-del-truco#sietes" },
  { label: "SEÑA DE CIEGO O TRES", href: "/senas-del-truco#tres" },
  { label: "CANTAR FLOR", href: "/reglas-del-truco#flor" },
  { label: "TORNEOS EN VIVO", href: "/torneos" },
  { label: "RANKING DE PULPERÍA", href: "/ranking" },
  { label: "ACADEMIA Y REPLAYS", href: "/academia/replays" },
  { label: "MANO PERFECTA 33", href: "/demo" },
  { label: "MODO 2V2 EN PAREJAS", href: "/reglas-truco-argentino#parejas" },
  { label: "ESTRATEGIA Y MENTIRA", href: "/reglas-del-truco#estrategia" }
];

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

  const { user, guestSession, openAuthModal, updateDisplayName } = useAuth();

  const [landingPanel, setLandingPanel] = useState<LandingPanel>("MAIN");
  const [activeGuideModal, setActiveGuideModal] = useState<GuideModalId>(null);
  const [copiedQuickTableLink, setCopiedQuickTableLink] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [isEditingAlias, setIsEditingAlias] = useState(false);
  const [targetCode, setTargetCode] = useState("");
  const [withFlor, setWithFlor] = useState(false);
  const [targetScore, setTargetScore] = useState<15 | 30>(15);
  const [mode, setMode] = useState<"1V1" | "2V2">("1V1");
  const [botTier, setBotTier] = useState<BotSkillTier | "RANDOM">("RANDOM");
  const [loading, setLoading] = useState(false);
  const [searchingMatch, setSearchingMatch] = useState(false);
  const [cancelingSearch, setCancelingSearch] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showOpenTables, setShowOpenTables] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [roomFilters, setRoomFilters] = useState<PublicRoomFilters>({});
  const visiblePublicRooms = filterPublicRooms(publicRooms, roomFilters);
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

  const [aliasPlaceholder, setAliasPlaceholder] = useState<string>(ALIAS_PLACEHOLDER_OPTIONS[0]);

  useEffect(() => {
    if (displayName.trim().length > 0 || roomCode) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let optionIdx = 0;
    let charIdx = ALIAS_PLACEHOLDER_OPTIONS[0].length;
    let deleting = true;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = ALIAS_PLACEHOLDER_OPTIONS[optionIdx];
      if (!deleting) {
        charIdx += 1;
        setAliasPlaceholder(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          deleting = true;
          timer = setTimeout(tick, 1700);
          return;
        }
        timer = setTimeout(tick, 75);
      } else {
        charIdx -= 1;
        setAliasPlaceholder(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          optionIdx = (optionIdx + 1) % ALIAS_PLACEHOLDER_OPTIONS.length;
          timer = setTimeout(tick, 320);
          return;
        }
        timer = setTimeout(tick, 42);
      }
    };

    timer = setTimeout(tick, 1800);
    return () => clearTimeout(timer);
  }, [displayName, roomCode]);

  useEffect(() => {
    if (user) {
      if (!isEditingAlias) {
        setDisplayName(user.displayName);
      }
    } else {
      setIsEditingAlias(false);
      if (guestSession.displayName && displayName === "") {
        setDisplayName(guestSession.displayName);
      }
    }
  }, [user, guestSession.displayName, isEditingAlias]);

  const effectiveDisplayName =
    user && !isEditingAlias ? user.displayName : displayName;

  const resolvedName = () =>
    effectiveDisplayName.trim() ||
    user?.displayName ||
    guestSession.displayName ||
    "Jugador";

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
      await socketClient.createRoom(resolvedName(), nextScore, nextMode, withFlor);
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
    setSearchingMatch(true);
    setLoading(true);
    setLastError(null);
    try {
      await socketClient.quickMatch(resolvedName(), targetScore, mode);
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "No se pudo encontrar mesa.");
      // Error surfaced via store.lastError
    } finally {
      setLoading(false);
      setSearchingMatch(false);
      setCancelingSearch(false);
    }
  };

  const handleWatchPublicRoom = async (roomId: string) => {
    setLoading(true);
    setLastError(null);
    try { await socketClient.joinAsSpectator(roomId, resolvedName()); }
    catch (error) { setLastError(error instanceof Error ? error.message : "No se pudo mirar la mesa."); }
    finally { setLoading(false); }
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
      await socketClient.createRoom(hostName, nextScore, nextMode, lobbyInfo.config.withFlor ?? false);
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
        aria-label="Configuración"
        title="Configuración"
        onClick={() => setSettingsOpen(true)}
        className="flex items-center gap-1.5 px-2 py-1 text-stone-300 hover:text-[#f5e6ca] text-xs font-medium transition"
      >
        <Settings className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        <span className="hidden md:inline">Configuración</span>
      </button>

      <UserMenu />
    </div>
  );

  // MENU screen: waiting room inside a created or joined room
  if (roomCode) {
    if (!lobbyInfo) {
      return (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0e0704]/60 backdrop-blur-sm p-4 select-none">
          {renderTopUtilityBar()}
          <AuthModal />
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
        <AuthModal />

        <section
          aria-label="Sala de Espera"
          className="pulperia-panel rounded-2xl p-6 sm:p-7 max-w-xl w-full text-[#f3e6cc] my-auto"
        >
          {lobbyInfo.config.withFlor && <p className="mb-4 text-sm text-amber-200">Con Flor · variante de la casa basada en Bonaerenses. Declaración inicial obligatoria; achico 4 fijo, al resto gana el chico.</p>}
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
      <AuthModal />

      {/* Main Left Container: black fade from right (transparent) -> left (solid black blend) */}
      <div className="pointer-events-auto w-full lg:w-[460px] min-h-full bg-gradient-to-l from-transparent via-black/75 to-black/95 px-6 sm:px-10 pt-16 lg:pt-10 pb-14 flex flex-col justify-between gap-5 overflow-y-auto pulperia-scroll">
        {/* Title with Crossed X Espada & Basto Behind + Dynamic Sweep Line */}
        <div className="pt-2">
          <div className="relative inline-block">
            {/* Crossed X Espada & Basto behind the title */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0 opacity-40"
            >
              <img
                src="/images/espada-real.png"
                alt=""
                width={112}
                height={112}
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain -rotate-45 -mr-10 drop-shadow-[0_0_16px_rgba(200,169,106,0.45)]"
              />
              <img
                src="/images/basto-real.png"
                alt=""
                width={112}
                height={112}
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain rotate-45 -ml-10 drop-shadow-[0_0_16px_rgba(52,211,153,0.35)]"
              />
            </div>

            <h1 className="relative z-10 text-4xl sm:text-5xl font-display uppercase tracking-[0.03em] text-[#f5e6ca] drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)] leading-none">
              LIAR&apos;S TRUCO
            </h1>
            <div className="relative z-10 w-full h-3 mt-2 flex items-center" aria-hidden="true">
              {/* Base rail matching exact title width */}
              <div className="w-full h-[1.5px] bg-[#C8A96A]/20 rounded-full" />
              {/* Sweeping golden beam */}
              <div className="animate-pulperia-sweep absolute top-1/2 -translate-y-1/2 h-[2.5px] w-12 rounded-full bg-gradient-to-r from-transparent via-[#f5e6ca] to-[#C8A96A] shadow-[0_0_10px_rgba(200,169,106,0.85)]" />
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
                <div className="relative flex items-center bg-gradient-to-r from-black/80 via-black/55 to-black/30 rounded-t-xl">
                  <input
                    id="pulperia-alias"
                    type="text"
                    maxLength={20}
                    readOnly={Boolean(user) && !isEditingAlias}
                    placeholder={aliasPlaceholder}
                    value={effectiveDisplayName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDisplayName(next);
                      if (!user) {
                        updateDisplayName(next);
                      }
                    }}
                    className={`w-full px-3.5 py-2.5 bg-transparent rounded-t-xl text-amber-50 placeholder:text-stone-300/80 font-serif italic tracking-wide text-base focus:outline-none ${
                      user && !isEditingAlias ? "pr-16 cursor-default text-[#f5e6ca]" : ""
                    }`}
                  />
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingAlias) {
                          updateDisplayName(displayName);
                          setIsEditingAlias(false);
                        } else {
                          setDisplayName(user.displayName);
                          setIsEditingAlias(true);
                        }
                      }}
                      className="absolute right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 border border-[#C8A96A]/35 hover:border-[#C8A96A] text-[10px] font-display tracking-wider uppercase text-[#C8A96A] hover:text-[#f5e6ca] transition"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                      <span>{isEditingAlias ? "Guardar" : "Editar"}</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handlePracticeBot(mode)}
                  className="relative overflow-hidden w-full py-3 px-4 bg-gradient-to-r from-[#195439] via-[#113b28]/90 to-[#113b28]/40 hover:from-[#1f6645] hover:via-[#164a32] hover:to-[#164a32]/60 rounded-b-xl active:scale-[0.99] disabled:opacity-50 text-[#f3e6cc] font-display text-xl tracking-wider uppercase transition flex items-center justify-center shadow-[0_0_24px_rgba(25,84,57,0.45)]"
                >
                  <span
                    aria-hidden="true"
                    className="animate-pulperia-cta-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
                  />
                  <span className="relative z-10">JUGAR AHORA</span>
                </button>
              </div>

              {/* NIVEL 2: Configuración de Partida — Segmented Control */}
              <div>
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
                    className={`py-2 px-2.5 rounded-lg font-display text-base tracking-wider uppercase transition flex items-center justify-center ${
                      mode === "1V1"
                        ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent text-[#f5e6ca] shadow-sm"
                        : "text-stone-400 hover:text-stone-200 hover:bg-gradient-to-r hover:from-white/10 hover:to-transparent"
                    }`}
                  >
                    <span>1v1 Clásico</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "2V2"}
                    onMouseEnter={() => setLobbyCameraFocus("CHAIR")}
                    onMouseLeave={() => setLobbyCameraFocus("DEFAULT")}
                    onClick={() => setMode("2V2")}
                    className={`py-2 px-2.5 rounded-lg font-display text-base tracking-wider uppercase transition flex items-center justify-center ${
                      mode === "2V2"
                        ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent text-[#f5e6ca] shadow-sm"
                        : "text-stone-400 hover:text-stone-200 hover:bg-gradient-to-r hover:from-white/10 hover:to-transparent"
                    }`}
                  >
                    <span>2v2 Señas</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <button type="button" disabled={loading} onClick={handleQuickMatch} className="w-full rounded-lg border border-amber-600/50 bg-black/40 px-4 py-3 text-amber-100 disabled:opacity-50">Partida rápida online</button>
                {searchingMatch && (
                  <div className="rounded-lg border border-amber-600/40 p-3 text-sm text-amber-100">
                    <p role="status" aria-live="polite">Buscando jugadores de nivel similar. El rango se amplía cada 10 segundos.</p>
                    <p className="mt-1 text-xs text-amber-200/70">MMR provisional de sesión; no es ELO de cuenta y se reinicia con el servidor.</p>
                    <button type="button" disabled={cancelingSearch} className="mt-2 rounded border border-amber-500 px-3 py-2 disabled:opacity-50" onClick={async () => { setCancelingSearch(true); await socketClient.cancelQuickMatch(); setCancelingSearch(false); }}>{cancelingSearch ? "Cancelando..." : "Cancelar búsqueda"}</button>
                  </div>
                )}
              </div>

              {/* NIVEL 3: Salas Online — Bordes Sutiles + Alineación Full Width */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      const proceed = () => {
                        setLastError(null);
                        setLandingPanel("CREATE");
                      };
                      if (!user) {
                        openAuthModal(
                          "Iniciá sesión para abrir salas privadas con tu nombre y guardar tus estadísticas.",
                          proceed
                        );
                        return;
                      }
                      proceed();
                    }}
                    className="py-2.5 px-3 rounded-lg border border-[#C8A96A]/20 bg-[#140e0a]/45 hover:border-[#C8A96A]/55 hover:bg-[#1e150f]/75 text-[#f3e6cc] font-display text-base tracking-wider uppercase transition flex items-center justify-center"
                  >
                    <span>Crear Sala</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setLastError(null);
                      setLandingPanel("JOIN");
                    }}
                    className="py-2.5 px-3 rounded-lg border border-[#C8A96A]/20 bg-[#140e0a]/45 hover:border-[#C8A96A]/55 hover:bg-[#1e150f]/75 text-[#f3e6cc] font-display text-base tracking-wider uppercase transition flex items-center justify-center"
                  >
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
                  className="w-full py-2.5 px-3 rounded-lg border border-[#C8A96A]/20 bg-[#140e0a]/45 hover:border-[#C8A96A]/55 hover:bg-[#1e150f]/75 text-[#f3e6cc] font-display text-base tracking-wider uppercase transition flex items-center justify-center"
                >
                  <span>Explorar Mesas Abiertas</span>
                </button>

                <button
                  type="button"
                  data-testid="enter-freeroam-btn"
                  disabled={loading}
                  onClick={() => {
                    setLastError(null);
                    useGameStore.getState().setFreeRoamMode(true);
                    void socketClient.subscribeHall(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-lg border border-[#C8A96A]/45 bg-gradient-to-r from-[#2c1d11]/85 via-[#21150c]/85 to-[#140e0a]/80 hover:border-[#C8A96A] hover:brightness-110 text-[#f5e6ca] font-display text-base tracking-wider uppercase transition flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                >
                  <Compass className="w-4 h-4 text-[#C8A96A]" />
                  <span>Caminar la Pulpería</span>
                </button>

                {showOpenTables && (
                  <div className="rounded-xl bg-black/75 border border-[#C8A96A]/25 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#C8A96A]">
                        Mesas ({visiblePublicRooms.length}/{publicRooms.length})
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
                    <PublicRoomFilterControls filters={roomFilters} onChange={setRoomFilters} />
                    <p aria-live="polite" className="sr-only">{visiblePublicRooms.length} mesas coinciden con los filtros</p>
                    {publicRooms.length === 0 ? (
                      <p className="text-[11px] text-stone-400 text-center py-2">
                        No hay mesas abiertas ahora. Creá una sala arriba.
                      </p>
                    ) : visiblePublicRooms.length === 0 ? (
                      <div className="py-2 text-center text-xs text-[#f3e6cc]">
                        <p>No hay mesas que coincidan con los filtros.</p>
                        <button type="button" onClick={() => setRoomFilters({})} className="mt-2 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96A]">Limpiar filtros</button>
                      </div>
                    ) : (
                      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                        {visiblePublicRooms.map((r) => (
                          <div
                            key={r.code}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#140e0a]/90 border border-[#C8A96A]/20"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#f3e6cc] truncate">
                                {r.hostDisplayName} · <span className="font-mono text-[#C8A96A]">{r.code}</span>
                              </div>
                              <div className="text-[10px] font-mono text-stone-400">
                                {r.mode} · {r.targetScore} pts{r.withFlor?" · Con Flor":""} · {r.playerCount}/{r.maxPlayers} · {r.status === "IN_GAME" ? "En partida" : "Esperando"}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={loading || (r.status !== "IN_GAME" && r.playerCount >= r.maxPlayers)}
                              onClick={() => void (r.status === "IN_GAME" ? handleWatchPublicRoom(r.roomId) : handleJoinPublicRoom(r.code))}
                              className="px-2.5 py-1 rounded bg-[#C8A96A] hover:bg-[#d4af37] text-[#140e0a] text-[10px] font-black uppercase tracking-wider shrink-0 disabled:opacity-40"
                            >
                              {r.status === "IN_GAME" ? "Mirar" : r.playerCount >= r.maxPlayers ? "Completa" : "Entrar"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* NIVEL 4: Meta-juego (Ghost / Sutil) */}
              <div className="pt-2 border-t border-[#C8A96A]/15">
                <div className="flex items-center justify-center gap-6 pt-1 text-sm text-stone-300">
                  <Link
                    href="/torneos"
                    onClick={(e) => {
                      if (!user) {
                        e.preventDefault();
                        openAuthModal(
                          "Iniciá sesión para inscribirte en torneos de Pulpería y sumar puntos oficiales.",
                          () => window.location.assign("/torneos")
                        );
                      }
                    }}
                    className="inline-flex items-center font-display tracking-wider uppercase hover:text-[#C8A96A] transition"
                  >
                    <span>Torneos</span>
                  </Link>
                  <span className="text-stone-600">·</span>
                  <Link
                    href="/ranking"
                    onClick={(e) => {
                      if (!user) {
                        e.preventDefault();
                        openAuthModal(
                          "Iniciá sesión para guardar tu historial y aparecer en el Ranking de la Pulpería.",
                          () => window.location.assign("/ranking")
                        );
                      }
                    }}
                    className="inline-flex items-center font-display tracking-wider uppercase hover:text-[#C8A96A] transition"
                  >
                    <span>Ranking</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {landingPanel === "CREATE" && (
            <div className="rounded-2xl bg-gradient-to-r from-black/85 via-black/65 to-black/35 backdrop-blur-xl border border-[#C8A96A]/25 p-4 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
              <div className="flex items-center justify-between pb-2 border-b border-[#C8A96A]/20">
                <span className="text-base font-display uppercase tracking-wider text-[#f5e6ca]">
                  Crear Sala Privada
                </span>
                <button
                  type="button"
                  onClick={() => setLandingPanel("MAIN")}
                  className="inline-flex items-center gap-1 text-xs font-display tracking-wider uppercase text-stone-400 hover:text-[#f5e6ca] transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver
                </button>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1.5">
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
                        className={`py-2.5 px-3 rounded-lg font-display text-sm tracking-wider uppercase border transition flex items-center justify-center ${
                          active
                            ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent border-[#C8A96A]/60 text-[#f5e6ca]"
                            : "bg-[#140e0a]/45 border-[#C8A96A]/20 text-stone-400 hover:text-[#f3e6cc] hover:border-[#C8A96A]/45"
                        }`}
                      >
                        <span>{m === "1V1" ? "1v1 Mano a Mano" : "2v2 En Parejas"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1.5">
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
                        className={`py-2.5 px-3 rounded-lg font-display text-sm tracking-wider uppercase border transition ${
                          active
                            ? "bg-gradient-to-r from-[#C8A96A]/35 via-[#C8A96A]/15 to-transparent border-[#C8A96A]/60 text-[#f5e6ca]"
                            : "bg-[#140e0a]/45 border-[#C8A96A]/20 text-stone-400 hover:text-[#f3e6cc] hover:border-[#C8A96A]/45"
                        }`}
                      >
                        A {pts} Puntos
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-amber-800/50 p-3 text-sm text-amber-100"><input type="checkbox" checked={withFlor} onChange={event=>setWithFlor(event.target.checked)} className="mt-1"/><span>Con Flor · variante de la casa<small className="mt-1 block text-xs text-stone-300">Base Bonaerenses adaptada: declaración inicial, 3 por Flor; Contraflor 6 (+3 por Flor adicional), achico 4 fijo, al resto gana el chico.</small></span></label>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleCreateRoom(mode, targetScore)}
                className="relative overflow-hidden w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#195439] via-[#113b28]/90 to-[#113b28]/40 hover:from-[#1f6645] hover:via-[#164a32] hover:to-[#164a32]/60 disabled:opacity-50 text-[#f3e6cc] font-display tracking-wider uppercase text-base transition shadow-[0_0_20px_rgba(25,84,57,0.4)]"
              >
                <span
                  aria-hidden="true"
                  className="animate-pulperia-cta-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
                />
                <span className="relative z-10">
                  {loading ? "Abriendo Mesa..." : "Abrir Sala Multijugador"}
                </span>
              </button>
            </div>
          )}

          {landingPanel === "JOIN" && (
            <form
              onSubmit={handleJoinRoom}
              className="rounded-2xl bg-gradient-to-r from-black/85 via-black/65 to-black/35 backdrop-blur-xl border border-[#C8A96A]/25 p-4 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#C8A96A]/20">
                <span className="text-base font-display uppercase tracking-wider text-[#f5e6ca]">
                  Unirse a una Mesa
                </span>
                <button
                  type="button"
                  onClick={() => setLandingPanel("MAIN")}
                  className="inline-flex items-center gap-1 text-xs font-display tracking-wider uppercase text-stone-400 hover:text-[#f5e6ca] transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Volver
                </button>
              </div>

              <div>
                <label
                  htmlFor="pulperia-room-code"
                  className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1.5"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/65 border border-[#C8A96A]/30 text-[#f3e6cc] placeholder-stone-500 font-mono uppercase tracking-[0.25em] text-sm focus:outline-none focus:border-[#C8A96A]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !targetCode.trim()}
                className="relative overflow-hidden w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#195439] via-[#113b28]/90 to-[#113b28]/40 hover:from-[#1f6645] hover:via-[#164a32] hover:to-[#164a32]/60 disabled:opacity-45 text-[#f3e6cc] font-display tracking-wider uppercase text-base transition shadow-[0_0_20px_rgba(25,84,57,0.4)]"
              >
                <span
                  aria-hidden="true"
                  className="animate-pulperia-cta-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
                />
                <span className="relative z-10">
                  {loading ? "Entrando..." : "Sentarse en la Mesa"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Full-Width Bottom SEO Infinite Uppercase Carousel */}
      <nav
        aria-label="Guías e índice del Truco Argentino"
        className="pulperia-marquee-wrap fixed bottom-0 inset-x-0 z-40 pointer-events-auto w-full overflow-hidden bg-gradient-to-t from-black/95 via-black/70 to-transparent py-2.5 border-t border-[#C8A96A]/10"
      >
        <div className="animate-pulperia-marquee items-center gap-7 text-xs font-display tracking-wider uppercase text-stone-400 whitespace-nowrap">
          {FOOTER_SEO_MARQUEE_ITEMS.map((item) => (
            <Link
              key={`seo-a-${item.label}`}
              href={item.href}
              className="hover:text-[#C8A96A] transition shrink-0"
            >
              {item.label}
            </Link>
          ))}
          {FOOTER_SEO_MARQUEE_ITEMS.map((item) => (
            <Link
              key={`seo-b-${item.label}`}
              href={item.href}
              aria-hidden="true"
              tabIndex={-1}
              className="hover:text-[#C8A96A] transition shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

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
