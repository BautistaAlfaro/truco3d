"use client";

import React, { useState } from "react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

export const LobbyView: React.FC = () => {
  const roomCode = useGameStore((s) => s.roomCode);
  const lobbyInfo = useGameStore((s) => s.lobbyInfo);
  const playerId = useGameStore((s) => s.playerId);
  const lastError = useGameStore((s) => s.lastError);

  const [displayName, setDisplayName] = useState("");
  const [targetCode, setTargetCode] = useState("");
  const [targetScore, setTargetScore] = useState<15 | 30>(15);
  const [mode, setMode] = useState<"1V1" | "2V2">("1V1");
  const [loading, setLoading] = useState(false);

  // If in a room that is currently in LOBBY phase
  if (roomCode && lobbyInfo && lobbyInfo.status === "LOBBY") {
    const me = lobbyInfo.players.find((p) => p.id === playerId);
    const isReady = me?.ready || false;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4 select-none">
        <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-6 max-w-lg w-full shadow-2xl text-slate-100 backdrop-blur-xl">
          <div className="text-center border-b border-slate-800 pb-4 mb-5">
            <span className="text-xs uppercase font-mono tracking-widest text-amber-400 font-bold">
              SALA DE ESPERA
            </span>
            <div className="text-4xl font-mono font-bold tracking-wider text-amber-300 mt-2">
              {roomCode}
            </div>
            <p className="text-xs text-slate-300 mt-1 font-serif">
              Modo {lobbyInfo.config.mode} • A {lobbyInfo.config.targetScore} puntos
            </p>
          </div>

          <div className="space-y-3 mb-6">
            <div className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Jugadores ({lobbyInfo.players.length}/{lobbyInfo.config.mode === "1V1" ? 2 : 4})
            </div>
            <div className="grid grid-cols-1 gap-2">
              {lobbyInfo.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80 border border-slate-700/60"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        p.connected ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                      }`}
                    />
                    <span className="font-medium text-sm text-slate-100">
                      {p.displayName} {p.id === playerId && "(Tú)"}
                    </span>
                  </div>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                      p.ready
                        ? "bg-emerald-900/60 text-emerald-300 border border-emerald-600/50"
                        : "bg-amber-900/60 text-amber-300 border border-amber-600/50"
                    }`}
                  >
                    {p.ready ? "LISTO" : "ESPERANDO"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => socketClient.setReady(!isReady)}
              className={`w-full py-3.5 rounded-xl font-bold tracking-wider text-sm transition shadow-lg ${
                isReady
                  ? "bg-rose-700 hover:bg-rose-600 text-white border border-rose-500"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400"
              }`}
            >
              {isReady ? "CANCELAR LISTO" : "ESTOY LISTO"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Not in a room: Create or Join Screen
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4 select-none">
      <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-7 max-w-md w-full shadow-2xl text-slate-100 backdrop-blur-2xl">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-serif font-black tracking-wider text-amber-400">
            TRUCO ARGENTINO 3D
          </h1>
          <p className="text-xs text-slate-300 mt-1 font-serif">
            Mesa interactiva • 1v1 y 2v2 • Partida con Bot
          </p>
        </div>

        {lastError && (
          <div className="p-3 mb-4 rounded-xl bg-rose-900/60 border border-rose-600 text-rose-200 text-xs font-medium">
            {lastError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Tu Nombre de Jugador
            </label>
            <input
              type="text"
              maxLength={20}
              placeholder="Ej: Santos Vega"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-800/90 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-slate-800">
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => setMode("1V1")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border ${
                  mode === "1V1"
                    ? "bg-amber-600 border-amber-400 text-white shadow-md"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700/60"
                }`}
              >
                Mano a Mano (1v1)
              </button>
              <button
                type="button"
                onClick={() => setMode("2V2")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border ${
                  mode === "2V2"
                    ? "bg-amber-600 border-amber-400 text-white shadow-md"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700/60"
                }`}
              >
                En Equipos (2v2)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => setTargetScore(15)}
                className={`py-2 rounded-xl text-xs font-bold transition border ${
                  targetScore === 15
                    ? "bg-amber-700/80 border-amber-500 text-amber-100"
                    : "bg-slate-800 border-slate-700 text-slate-300"
                }`}
              >
                A 15 Puntos (Corto)
              </button>
              <button
                type="button"
                onClick={() => setTargetScore(30)}
                className={`py-2 rounded-xl text-xs font-bold transition border ${
                  targetScore === 30
                    ? "bg-amber-700/80 border-amber-500 text-amber-100"
                    : "bg-slate-800 border-slate-700 text-slate-300"
                }`}
              >
                A 30 Puntos (Completo)
              </button>
            </div>

            {/* Solo Practice vs Bots */}
            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <button
                disabled={loading || !displayName.trim()}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await socketClient.createRoomWithBot(displayName.trim(), targetScore, "1V1");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="py-3 px-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] disabled:opacity-50 text-white font-bold rounded-xl transition text-xs shadow-lg flex items-center justify-center gap-1.5 border border-emerald-400/40"
              >
                <span>🤖</span>
                <span>BOT 1v1</span>
              </button>

              <button
                disabled={loading || !displayName.trim()}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await socketClient.createRoomWithBot(displayName.trim(), targetScore, "2V2");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="py-3 px-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] disabled:opacity-50 text-white font-bold rounded-xl transition text-xs shadow-lg flex items-center justify-center gap-1.5 border border-cyan-400/40"
              >
                <span>👥</span>
                <span>BOTS 2v2 (SEÑAS)</span>
              </button>
            </div>

            <button
              disabled={loading || !displayName.trim()}
              onClick={async () => {
                setLoading(true);
                try {
                  await socketClient.createRoom(displayName.trim(), targetScore, mode);
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] disabled:opacity-50 text-slate-100 font-bold rounded-xl transition text-sm shadow-lg mb-4 border border-slate-600"
            >
              CREAR SALA MULTIJUGADOR
            </button>

            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-slate-800 w-full" />
              <span className="bg-slate-900 px-3 text-[11px] uppercase font-mono text-slate-400">
                O unirse con código
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="CÓDIGO (Ej: K7PX2A)"
                maxLength={8}
                value={targetCode}
                onChange={(e) => setTargetCode(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 uppercase font-mono text-sm tracking-wider"
              />
              <button
                disabled={loading || !displayName.trim() || !targetCode.trim()}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await socketClient.joinRoom(targetCode.trim(), displayName.trim());
                  } finally {
                    setLoading(false);
                  }
                }}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl transition text-sm border border-amber-400"
              >
                ENTRAR
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
