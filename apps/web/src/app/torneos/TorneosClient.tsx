"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy, Users, Plus, RefreshCw, ArrowLeft, Crown } from "lucide-react";
import { TournamentBracket } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";

export const TorneosClient: React.FC = () => {
  const [tournaments, setTournaments] = useState<TournamentBracket[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("Copa Pulpería Nocturna");
  const [organizerName, setOrganizerName] = useState("Parroquiano");
  const [maxPlayers, setMaxPlayers] = useState<4 | 8>(4);
  const [targetScore, setTargetScore] = useState<15 | 30>(15);
  const [joinName, setJoinName] = useState("Parroquiano");

  const refresh = async () => {
    setLoading(true);
    try {
      const list = await socketClient.listTournaments();
      setTournaments(list);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "No se pudieron cargar los torneos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    const s = socketClient.connect();
    const onUpdated = (list: TournamentBracket[]) => {
      if (Array.isArray(list)) setTournaments(list);
    };
    s.on("tournaments_updated", onUpdated);
    return () => {
      s.off("tournaments_updated", onUpdated);
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !organizerName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await socketClient.createTournament(
        name.trim(),
        maxPlayers,
        targetScore,
        organizerName.trim()
      );
      await refresh();
    } catch (err: any) {
      setError(err?.message || "No se pudo crear el torneo.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (tournamentId: string) => {
    setError(null);
    try {
      await socketClient.joinTournament(tournamentId, joinName.trim() || "Parroquiano");
      await refresh();
    } catch (err: any) {
      setError(err?.message || "No se pudo inscribir.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#f3e6cc] px-4 py-8 md:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C8A96A]/20 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/jugar"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#140e0a]/60 border border-[#C8A96A]/25 hover:border-[#C8A96A]/60 text-xs font-display tracking-wider uppercase text-stone-300 hover:text-[#f5e6ca] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver a Mesas
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-display uppercase tracking-wider text-[#f5e6ca] flex items-center gap-2">
                <Trophy className="w-6 h-6 text-[#C8A96A]" />
                Torneos Online de la Pulpería
              </h1>
              <p className="text-xs font-mono text-stone-400">
                Llaves de eliminación directa (4 u 8 jugadores) · Truco Argentino 1v1
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#140e0a]/60 border border-[#C8A96A]/30 hover:border-[#C8A96A] text-xs font-display tracking-wider uppercase text-[#f3e6cc] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-950/70 border border-red-500/40 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Tournament Form */}
          <form
            onSubmit={handleCreate}
            className="pulperia-panel rounded-2xl p-5 space-y-4 h-fit"
          >
            <h2 className="text-base font-display uppercase tracking-wider text-[#C8A96A] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Armar Torneo
            </h2>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-[#bfa984]">Nombre del Torneo</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                className="w-full px-3 py-2 rounded-lg bg-[#0d0705] border border-[#c59b4f]/30 text-sm text-[#f3e6cc] focus:outline-none focus:border-[#c59b4f]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono text-[#bfa984]">Tu Apodo</label>
              <input
                type="text"
                value={organizerName}
                onChange={(e) => {
                  setOrganizerName(e.target.value);
                  setJoinName(e.target.value);
                }}
                maxLength={24}
                className="w-full px-3 py-2 rounded-lg bg-[#0d0705] border border-[#c59b4f]/30 text-sm text-[#f3e6cc] focus:outline-none focus:border-[#c59b4f]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono text-[#bfa984]">Cupo</label>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value) as 4 | 8)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0d0705] border border-[#c59b4f]/30 text-sm text-[#f3e6cc]"
                >
                  <option value={4}>4 jugadores</option>
                  <option value={8}>8 jugadores</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono text-[#bfa984]">Puntos</label>
                <select
                  value={targetScore}
                  onChange={(e) => setTargetScore(Number(e.target.value) as 15 | 30)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0d0705] border border-[#c59b4f]/30 text-sm text-[#f3e6cc]"
                >
                  <option value={15}>A 15 pts</option>
                  <option value={30}>A 30 pts</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] hover:brightness-110 text-[#fff8ea] font-serif font-black text-xs uppercase tracking-[0.18em] transition disabled:opacity-50"
            >
              {creating ? "Creando..." : "Abrir Inscripción"}
            </button>
          </form>

          {/* Active Tournaments */}
          <div className="lg:col-span-2 space-y-4">
            {tournaments.length === 0 ? (
              <div className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/20 p-8 text-center space-y-2">
                <Trophy className="w-8 h-8 text-[#c59b4f]/60 mx-auto" />
                <p className="text-sm text-[#bfa984]">
                  Todavía no hay torneos abiertos en esta sesión. Creá el primero a la izquierda.
                </p>
              </div>
            ) : (
              tournaments.map((t) => {
                const champion = t.championId
                  ? t.participants.find((p) => p.id === t.championId)
                  : null;
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/30 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-serif font-bold text-[#f3e6cc]">{t.name}</h3>
                        <p className="text-xs font-mono text-[#bfa984]">
                          {t.participants.length}/{t.maxPlayers} inscriptos · {t.targetScore} pts ·{" "}
                          <span className="text-[#c59b4f] font-bold">{t.status}</span>
                        </p>
                      </div>

                      {t.status === "OPEN" && (
                        <button
                          type="button"
                          onClick={() => void handleJoin(t.id)}
                          className="px-3.5 py-2 rounded-lg bg-[#c59b4f] hover:bg-[#d4af37] text-[#1a0f0a] text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                        >
                          <Users className="w-3.5 h-3.5" />
                          Inscribirme
                        </button>
                      )}
                    </div>

                    {champion && (
                      <div className="px-3 py-2 rounded-xl bg-amber-950/60 border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400" />
                        Campeón: {champion.displayName}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {t.rounds.map((round, rIdx) => (
                        <div
                          key={`${t.id}_r${rIdx}`}
                          className="rounded-xl bg-[#0f0805] border border-[#c59b4f]/15 p-3 space-y-2"
                        >
                          <div className="text-[10px] font-mono uppercase tracking-widest text-[#c59b4f]">
                            {rIdx === t.rounds.length - 1 ? "Final" : `Ronda ${rIdx + 1}`}
                          </div>
                          {round.map((m) => (
                            <div
                              key={m.matchId}
                              className="px-2.5 py-2 rounded-lg bg-[#190f0a] border border-[#c59b4f]/15 text-xs space-y-1"
                            >
                              <div className="flex justify-between">
                                <span
                                  className={
                                    m.winnerId && m.winnerId === m.playerA?.id
                                      ? "text-emerald-400 font-bold"
                                      : "text-[#f3e6cc]"
                                  }
                                >
                                  {m.playerA?.displayName || "Por definir"}
                                </span>
                                <span className="text-[10px] font-mono text-[#bfa984]">vs</span>
                                <span
                                  className={
                                    m.winnerId && m.winnerId === m.playerB?.id
                                      ? "text-emerald-400 font-bold"
                                      : "text-[#f3e6cc]"
                                  }
                                >
                                  {m.playerB?.displayName || "Por definir"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
