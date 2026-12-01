"use client";

import React, { useState } from "react";
import {
  Armchair,
  ArrowLeft,
  Award,
  Compass,
  Crown,
  Eye,
  MessageCircle,
  Send,
  Sparkles,
  Swords,
  Users,
  X
} from "lucide-react";
import { HALL_BAR_STOOLS, HALL_STATIONS } from "../../lib/hall-layout";
import { socketClient } from "../../network/socket-client";
import { HallStationId, useGameStore } from "../../store/game-store";

const FREE_BAR_STOOLS = new Set([2, 4, 7]);

function getEffectiveAlias(): string {
  const name = useGameStore.getState().displayName.trim();
  return name.length > 0 ? name.slice(0, 20) : "Parroquiano";
}

export const FreeRoamHud: React.FC = () => {
  const hallSnapshot = useGameStore((s) => s.hallSnapshot);
  const hallPulses = useGameStore((s) => s.hallPulses);
  const hallChatMessages = useGameStore((s) => s.hallChatMessages);
  const activeBarSeat = useGameStore((s) => s.activeBarSeat);
  const activeStation = useGameStore((s) => s.activeStation);
  const inspectedTableRoomId = useGameStore((s) => s.inspectedTableRoomId);
  const nearestHallPrompt = useGameStore((s) => s.nearestHallPrompt);

  const setActiveBarSeat = useGameStore((s) => s.setActiveBarSeat);
  const setActiveStation = useGameStore((s) => s.setActiveStation);
  const setInspectedTableRoomId = useGameStore((s) => s.setInspectedTableRoomId);
  const setFreeRoamTarget = useGameStore((s) => s.setFreeRoamTarget);
  const exitFreeRoam = useGameStore((s) => s.exitFreeRoam);

  const [chatText, setChatText] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const tables = hallSnapshot?.tables ?? [];
  const inspectedTable = inspectedTableRoomId
    ? tables.find((t) => t.roomId === inspectedTableRoomId) ?? null
    : null;
  const activeStationDef = activeStation
    ? HALL_STATIONS.find((s) => s.id === activeStation) ?? null
    : null;

  const handleExit = () => {
    exitFreeRoam();
    void socketClient.subscribeHall(false);
  };

  const handleQuickJumpStation = (stationId: HallStationId) => {
    const def = HALL_STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    setStatusError(null);
    setActiveBarSeat(null);
    setInspectedTableRoomId(null);
    setActiveStation(null);
    setFreeRoamTarget({
      x: def.approachX,
      z: def.approachZ,
      yaw: def.approachYaw,
      stationId: def.id
    });
  };

  const handleWalkCenter = () => {
    setStatusError(null);
    setActiveBarSeat(null);
    setActiveStation(null);
    setInspectedTableRoomId(null);
    setFreeRoamTarget({ x: 0, z: 2.35, yaw: 0 });
  };

  const handleSitBarStool = (seatIndex: number) => {
    const stool = HALL_BAR_STOOLS[seatIndex];
    if (!stool) return;
    setStatusError(null);
    setActiveStation(null);
    setInspectedTableRoomId(null);
    setFreeRoamTarget({
      x: stool.x,
      z: stool.z + 0.45,
      yaw: 0,
      barSeatIndex: seatIndex
    });
  };

  const handleSendBarChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    setStatusError(null);
    const res = await socketClient.sendHallChat(trimmed, {
      displayName: getEffectiveAlias(),
      barSeatIndex: activeBarSeat ?? undefined
    });
    if (res.success) {
      setChatText("");
    } else if (res.message) {
      setStatusError(res.message);
    }
  };

  const handleJoinTable = async (code: string) => {
    setBusyAction(true);
    setStatusError(null);
    try {
      await socketClient.joinRoom(code, getEffectiveAlias());
      void socketClient.subscribeHall(false);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "No se pudo unir a la mesa.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleSpectateTable = async (roomId: string) => {
    setBusyAction(true);
    setStatusError(null);
    try {
      await socketClient.joinAsSpectator(roomId, getEffectiveAlias());
      void socketClient.subscribeHall(false);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "No se pudo espectar la mesa.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleStartGuidedMaestro = async () => {
    setBusyAction(true);
    setStatusError(null);
    try {
      await socketClient.createDemoRoom(getEffectiveAlias());
      void socketClient.subscribeHall(false);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "No se pudo iniciar la mano guiada.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleTriggerNearest = () => {
    if (!nearestHallPrompt) return;
    if (nearestHallPrompt.kind === "BAR_STOOL" && nearestHallPrompt.seatIndex !== undefined) {
      setActiveBarSeat(nearestHallPrompt.seatIndex);
    } else if (nearestHallPrompt.kind === "STATION" && nearestHallPrompt.stationId) {
      setActiveStation(nearestHallPrompt.stationId);
    } else if (nearestHallPrompt.kind === "TABLE" && nearestHallPrompt.tableRoomId) {
      setInspectedTableRoomId(nearestHallPrompt.tableRoomId);
    }
  };

  return (
    <div
      data-testid="freeroam-hud"
      className="fixed inset-0 z-30 pointer-events-none select-none flex flex-col justify-between p-4 sm:p-5"
    >
      {/* Top Bar: Back, Hall Live Counter, 1-Click Quick Jumps */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="freeroam-exit-btn"
            onClick={handleExit}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-black/75 border border-[#C8A96A]/45 hover:border-[#C8A96A] text-[#f5e6ca] text-xs font-display tracking-wider uppercase transition shadow-lg backdrop-blur-md"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C8A96A]" />
            <span>Volver al Menú</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg bg-black/70 border border-[#C8A96A]/25 text-[11px] font-mono text-[#e8d5b5] backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
            <span>{hallSnapshot?.totalActiveTables ?? 0} mesas activas</span>
            <span className="text-[#C8A96A]/50">·</span>
            <span>{hallSnapshot?.totalOnlinePlayers ?? 0} parroquianos</span>
          </div>
        </div>

        {/* 1-Click Quick Jumps (Accessible across desktop, mobile, and low-tier) */}
        <nav
          aria-label="Atajos del Gran Salón"
          className="flex flex-wrap items-center gap-1.5 bg-black/70 border border-[#C8A96A]/25 rounded-xl p-1.5 backdrop-blur-md shadow-xl"
        >
          <button
            type="button"
            onClick={handleWalkCenter}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-display tracking-wider uppercase text-stone-200 hover:bg-[#C8A96A]/20 hover:text-[#f5e6ca] transition flex items-center gap-1"
          >
            <Compass className="w-3.5 h-3.5 text-[#C8A96A]" />
            <span>Centro</span>
          </button>
          {HALL_STATIONS.map((station) => (
            <button
              key={station.id}
              type="button"
              data-testid={`quick-jump-${station.id}`}
              onClick={() => handleQuickJumpStation(station.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-display tracking-wider uppercase transition ${
                activeStation === station.id
                  ? "bg-[#C8A96A]/30 text-[#fde68a] border border-[#C8A96A]/60"
                  : "text-stone-300 hover:bg-[#C8A96A]/15 hover:text-[#f5e6ca]"
              }`}
            >
              {station.shortLabel}
            </button>
          ))}
        </nav>
      </div>

      {/* Middle Area: Modals (Station / Table Inspector / Bar Chat) */}
      <div className="flex-1 flex items-center justify-center py-4">
        {statusError && (
          <div className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#5e1821]/95 border border-[#c23b4b] text-xs text-[#f5e6ca] shadow-2xl flex items-center gap-2">
            <span>{statusError}</span>
            <button
              type="button"
              aria-label="Cerrar error"
              onClick={() => setStatusError(null)}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Interactive Station Modal */}
        {activeStationDef && (
          <section
            data-testid={`station-modal-${activeStationDef.id}`}
            className="pointer-events-auto w-full max-w-lg rounded-2xl bg-[#110b08]/95 border border-[#C8A96A]/55 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-md space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#C8A96A]">
                  Estación del Salón
                </span>
                <h2 className="text-xl font-display uppercase tracking-wider text-[#f5e6ca]">
                  {activeStationDef.label}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar estación"
                onClick={() => setActiveStation(null)}
                className="p-1.5 rounded-lg border border-[#C8A96A]/25 text-stone-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#e8d5b5]/85 leading-relaxed">
              {activeStationDef.description}
            </p>

            {activeStationDef.id === "MOSTRADOR" && (
              <div className="space-y-3">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#C8A96A]">
                  Elegí una banqueta libre en la barra:
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {HALL_BAR_STOOLS.map((stool) => {
                    const open = FREE_BAR_STOOLS.has(stool.seatIndex);
                    return (
                      <button
                        key={stool.seatIndex}
                        type="button"
                        data-testid={`bar-stool-btn-${stool.seatIndex}`}
                        onClick={() => handleSitBarStool(stool.seatIndex)}
                        className={`py-2 px-1.5 rounded-lg border text-[11px] font-mono transition flex flex-col items-center gap-1 ${
                          open
                            ? "border-[#C8A96A]/65 bg-[#291a10]/80 text-[#f5e6ca] hover:bg-[#3d2616]"
                            : "border-stone-700/60 bg-black/50 text-stone-400 hover:border-[#C8A96A]/45"
                        }`}
                      >
                        <Armchair className="w-3.5 h-3.5 text-[#C8A96A]" />
                        <span>#{stool.seatIndex + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeStationDef.id === "PIZARRA_TORNEOS" && (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pulperia-scroll pr-1">
                {tables.length === 0 ? (
                  <p className="text-xs italic text-stone-400">
                    No hay mesas públicas abiertas en este instante. Creá una desde el menú o sentate con el Maestro.
                  </p>
                ) : (
                  tables.map((t) => (
                    <div
                      key={t.roomId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/55 border border-[#C8A96A]/25"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-[#f5e6ca]">
                          Mesa {t.code} · {t.mode} ({t.targetScore} pts)
                        </span>
                        <span className="block text-[10px] font-mono text-stone-400">
                          {t.playerCount}/{t.maxPlayers} jugadores · {t.status === "IN_GAME" ? "En Juego" : "Abierta"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStation(null);
                          setInspectedTableRoomId(t.roomId);
                        }}
                        className="px-2.5 py-1 rounded bg-[#C8A96A]/25 border border-[#C8A96A]/50 text-[11px] font-mono text-[#f5e6ca] hover:bg-[#C8A96A]/40"
                      >
                        Ver
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeStationDef.id === "MESA_MAESTRO" && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-black/55 border border-[#C8A96A]/25 text-xs text-stone-300 space-y-1">
                  <p className="font-bold text-[#f5e6ca] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#C8A96A]" />
                    La Mano Perfecta (2v2 Guiada)
                  </p>
                  <p>
                    Entrenamiento instantáneo con cartas sembradas para dominar señas, envido y ruleta rusa sin esperar sala.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleStartGuidedMaestro()}
                  className="w-full py-2.5 rounded-xl bg-[#195439] hover:bg-[#1f6645] border border-[#C8A96A]/60 text-[#f5e6ca] font-display tracking-wider uppercase text-sm transition"
                >
                  {busyAction ? "Preparando Mesa..." : "Jugar Mano Guiada"}
                </button>
              </div>
            )}

            {activeStationDef.id === "CUADRO_HONOR" && (
              <div className="space-y-3 max-h-56 overflow-y-auto pulperia-scroll pr-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#C8A96A] flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  Últimos ecos del salón
                </div>
                {hallPulses.length === 0 ? (
                  <p className="text-xs italic text-stone-400">
                    La noche recién arranca. Cuando haya envido, truco o ruleta en las mesas, verás los ecos acá.
                  </p>
                ) : (
                  hallPulses.slice(0, 6).map((pulse) => (
                    <div
                      key={pulse.pulseId}
                      className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-black/55 border border-[#C8A96A]/20"
                    >
                      <span className="text-[#f5e6ca] font-mono">{pulse.label}</span>
                      <span className="text-[10px] font-mono text-[#C8A96A]">Mesa {pulse.code}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeStationDef.id === "EL_RESERVADO" && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#24110f]/80 border border-[#C8A96A]/40 text-xs text-[#e8d5b5] space-y-1.5">
                  <p className="font-bold text-[#fde68a] flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#C8A96A]" />
                    Elegibilidad de Mesa VIP
                  </p>
                  <p>
                    Mesas a 30 puntos (2v2 / 1v1). Acceso 100% gratuito por trayectoria y conducta en la pulpería, sin apuestas reales ni compras.
                  </p>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto pulperia-scroll">
                  {tables.filter((t) => t.targetScore === 30).length === 0 ? (
                    <p className="text-xs italic text-stone-400">
                      No hay mesas de 30 puntos activas ahora mismo en el Reservado.
                    </p>
                  ) : (
                    tables
                      .filter((t) => t.targetScore === 30)
                      .map((t) => (
                        <div
                          key={t.roomId}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-black/60 border border-[#C8A96A]/30"
                        >
                          <span className="font-mono text-xs text-[#f5e6ca]">
                            Mesa {t.code} · {t.mode} · {t.playerCount}/{t.maxPlayers}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleSpectateTable(t.roomId)}
                            className="px-2.5 py-1 rounded bg-[#C8A96A]/25 border border-[#C8A96A]/55 text-[11px] font-mono text-[#f5e6ca]"
                          >
                            Espectar
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Table Inspector Modal */}
        {inspectedTable && (
          <section
            data-testid="table-inspector-modal"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#110b08]/95 border border-[#C8A96A]/55 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-md space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C8A96A]">
                  Inspección de Mesa
                </span>
                <h2 className="text-xl font-display uppercase tracking-wider text-[#f5e6ca]">
                  Mesa {inspectedTable.code} · {inspectedTable.mode}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar inspector de mesa"
                onClick={() => setInspectedTableRoomId(null)}
                className="p-1.5 rounded-lg border border-[#C8A96A]/25 text-stone-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
              <div className="p-2 rounded-lg bg-black/55 border border-[#C8A96A]/20">
                <span className="block text-[10px] text-stone-400">Meta</span>
                <span className="text-[#f5e6ca] font-bold">{inspectedTable.targetScore} pts</span>
              </div>
              <div className="p-2 rounded-lg bg-black/55 border border-[#C8A96A]/20">
                <span className="block text-[10px] text-stone-400">Sentados</span>
                <span className="text-[#f5e6ca] font-bold">
                  {inspectedTable.playerCount}/{inspectedTable.maxPlayers}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-black/55 border border-[#C8A96A]/20">
                <span className="block text-[10px] text-stone-400">Mirones</span>
                <span className="text-[#f5e6ca] font-bold">{inspectedTable.spectatorCount}</span>
              </div>
            </div>

            {inspectedTable.seats.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#C8A96A] flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  <span>Parroquianos en la mesa</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {inspectedTable.seats.map((seat) => (
                    <div
                      key={`${seat.seat}-${seat.displayName}`}
                      className="px-2.5 py-1.5 rounded bg-black/55 border border-[#C8A96A]/20 text-xs text-[#f5e6ca] truncate"
                    >
                      #{seat.seat + 1} · {seat.displayName}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {inspectedTable.status === "WAITING" &&
                inspectedTable.playerCount < inspectedTable.maxPlayers && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleJoinTable(inspectedTable.code)}
                    className="py-2.5 px-3 rounded-xl bg-[#195439] hover:bg-[#1f6645] border border-[#C8A96A]/65 text-[#f5e6ca] font-display text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
                  >
                    <Swords className="w-4 h-4 text-[#C8A96A]" />
                    <span>Unirse</span>
                  </button>
                )}

              <button
                type="button"
                disabled={busyAction}
                onClick={() => void handleSpectateTable(inspectedTable.roomId)}
                className={`py-2.5 px-3 rounded-xl bg-[#271810] hover:bg-[#362116] border border-[#C8A96A]/50 text-[#f5e6ca] font-display text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                  inspectedTable.status !== "WAITING" ||
                  inspectedTable.playerCount >= inspectedTable.maxPlayers
                    ? "col-span-2"
                    : ""
                }`}
              >
                <Eye className="w-4 h-4 text-[#C8A96A]" />
                <span>Espectar</span>
              </button>
            </div>
          </section>
        )}

        {/* Barstool Social Chat Panel */}
        {activeBarSeat !== null && !activeStationDef && !inspectedTable && (
          <section
            data-testid="bar-chat-panel"
            className="pointer-events-auto self-end w-full max-w-md ml-auto rounded-2xl bg-[#110b08]/92 border border-[#C8A96A]/50 p-4 shadow-2xl backdrop-blur-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#C8A96A]" />
                <span className="font-display text-sm uppercase tracking-wider text-[#f5e6ca]">
                  Charla de Barra · Banqueta #{activeBarSeat + 1}
                </span>
              </div>
              <button
                type="button"
                data-testid="bar-standup-btn"
                onClick={() => setActiveBarSeat(null)}
                className="px-2.5 py-1 rounded-lg bg-black/60 border border-[#C8A96A]/35 text-[11px] font-mono text-[#e8d5b5] hover:border-[#C8A96A]"
              >
                Pararse (Esc)
              </button>
            </div>

            <div className="h-36 overflow-y-auto space-y-1.5 pr-1 pulperia-scroll bg-black/40 rounded-xl p-2.5 border border-[#C8A96A]/15">
              {hallChatMessages.length === 0 ? (
                <p className="text-xs italic text-[#bfa984]/80">
                  El cantinero limpia un vaso. Saludá a los que están en la barra...
                </p>
              ) : (
                hallChatMessages.map((msg) => (
                  <div key={msg.id} className="text-xs leading-snug">
                    <span className="font-bold text-[#e3be74]">
                      {msg.senderName}
                      {msg.barSeatIndex !== undefined ? ` (#${msg.barSeatIndex + 1})` : ""}:
                    </span>{" "}
                    <span className="text-[#f3e6cc]">{msg.text}</span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendBarChat} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={200}
                aria-label="Mensaje en la barra"
                placeholder="Decí algo en la barra..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-black/65 border border-[#C8A96A]/30 focus:border-[#C8A96A] text-xs text-[#f5e6ca] placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Enviar mensaje en la barra"
                className="px-3 py-2 rounded-lg bg-[#C8A96A]/25 hover:bg-[#C8A96A]/40 border border-[#C8A96A]/60 text-[#f5e6ca] transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </section>
        )}
      </div>

      {/* Bottom Controls Legend + Proximity Prompt */}
      <div className="flex flex-col items-center gap-2">
        {nearestHallPrompt &&
          !activeStationDef &&
          !inspectedTable &&
          activeBarSeat === null && (
            <button
              type="button"
              data-testid="proximity-interact-btn"
              onClick={handleTriggerNearest}
              className="pointer-events-auto px-4 py-2 rounded-xl bg-black/85 border border-[#C8A96A] text-[#f5e6ca] text-xs font-mono tracking-wide shadow-[0_0_24px_rgba(200,169,106,0.35)] hover:bg-[#23170f] transition flex items-center gap-2"
            >
              <span className="px-1.5 py-0.5 rounded bg-[#C8A96A] text-black font-bold">
                E
              </span>
              <span>{nearestHallPrompt.label}</span>
            </button>
          )}

        <div className="px-3.5 py-1.5 rounded-full bg-black/65 border border-[#C8A96A]/20 text-[10px] font-mono text-[#bfa984] backdrop-blur-sm">
          WASD moverse · Arrastrá el mouse para mirar · Clic en el piso para caminar · [E] interactuar
        </div>
      </div>
    </div>
  );
};
