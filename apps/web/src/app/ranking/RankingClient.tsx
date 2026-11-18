"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Flame, RotateCcw, Sparkles, Trophy } from "lucide-react";
import {
  DEFAULT_PLAYER_STATS,
  getPlayerStats,
  PlayerStats,
  resetPlayerStats
} from "../../lib/player-stats";

const HALL_OF_FAME = [
  { name: "Don Renzo (Leyenda)", elo: 1840, streak: 9, title: "Zorro de la Pulpería" },
  { name: "La Lechuza (Taimado)", elo: 1620, streak: 6, title: "Lectura Fría" },
  { name: "El Carpincho (Astuto)", elo: 1480, streak: 4, title: "Rey del Envido" },
  { name: "El Paisano (Novato)", elo: 1210, streak: 2, title: "Parroquiano Fiel" }
];

export const RankingClient: React.FC = () => {
  const [stats, setStats] = useState<PlayerStats>(DEFAULT_PLAYER_STATS);

  useEffect(() => {
    setStats(getPlayerStats());
  }, []);

  const winRate =
    stats.matchesPlayed > 0
      ? Math.round((stats.matchesWon / stats.matchesPlayed) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#050505] text-[#f3e6cc] px-4 py-8 md:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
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
                <Award className="w-6 h-6 text-[#C8A96A]" />
                Estadísticas y Ranking de la Pulpería
              </h1>
              <p className="text-xs font-mono text-stone-400">
                Tu historial local de victorias, rachas y 33 de Envido
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetPlayerStats();
              setStats(DEFAULT_PLAYER_STATS);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#140e0a]/60 border border-[#C8A96A]/25 hover:border-red-400/50 text-xs font-display tracking-wider uppercase text-stone-300 hover:text-red-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar Historial
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="pulperia-panel rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">
              Partidas Jugadas
            </span>
            <div className="text-3xl font-display tracking-wider text-[#f5e6ca]">
              {stats.matchesPlayed}
            </div>
            <div className="text-[11px] font-mono text-[#C8A96A]">
              {stats.matchesWon} victorias ({winRate}%)
            </div>
          </div>

          <div className="pulperia-panel rounded-2xl p-4 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Racha Actual
            </span>
            <div className="text-2xl font-serif font-black text-amber-300">
              {stats.currentStreak}
            </div>
            <div className="text-[11px] font-mono text-[#bfa984]">victorias al hilo</div>
          </div>

          <div className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/30 p-4 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#bfa984] flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-[#c59b4f]" />
              Mejor Racha
            </span>
            <div className="text-2xl font-serif font-black text-[#f3e6cc]">
              {stats.bestStreak}
            </div>
            <div className="text-[11px] font-mono text-[#bfa984]">récord personal</div>
          </div>

          <div className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/30 p-4 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#bfa984] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              33 de Envido
            </span>
            <div className="text-2xl font-serif font-black text-emerald-300">
              {stats.envidos33Count}
            </div>
            <div className="text-[11px] font-mono text-[#bfa984]">manos soñadas</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#160d08] border border-[#c59b4f]/30 p-5 space-y-3">
          <h2 className="text-sm font-mono uppercase tracking-[0.2em] text-[#c59b4f] font-bold">
            Tabla de Leyendas de la Pulpería
          </h2>
          <div className="space-y-2">
            {HALL_OF_FAME.map((row, idx) => (
              <div
                key={row.name}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0f0805] border border-[#c59b4f]/15 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#c59b4f]">#{idx + 1}</span>
                  <div>
                    <div className="font-bold text-[#f3e6cc]">{row.name}</div>
                    <div className="text-[10px] font-mono text-[#bfa984]">{row.title}</div>
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-amber-300">{row.elo} ELO</div>
                  <div className="text-[10px] text-[#bfa984]">Racha {row.streak}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
