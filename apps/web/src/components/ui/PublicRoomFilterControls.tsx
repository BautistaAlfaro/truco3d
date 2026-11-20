"use client";

import React from "react";
import type { PublicRoomFilters } from "../../lib/public-room-filters";

export function PublicRoomFilterControls({ filters, onChange }: { filters: PublicRoomFilters; onChange: (filters: PublicRoomFilters) => void }) {
  const controlClass = "w-full rounded border border-[#C8A96A]/60 bg-[#140e0a] p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96A]";
  return (
    <fieldset className="grid grid-cols-2 gap-2 text-xs text-[#f3e6cc]">
      <legend className="sr-only">Filtrar mesas</legend>
      <label>Modo
        <select aria-label="Modo de mesa" className={controlClass} value={filters.mode ?? ""} onChange={event => onChange({ ...filters, mode: event.target.value as PublicRoomFilters["mode"] || undefined })}>
          <option value="">Todos</option><option value="1V1">1v1</option><option value="2V2">2v2</option>
        </select>
      </label>
      <label>Puntaje
        <select aria-label="Puntaje de mesa" className={controlClass} value={filters.targetScore ?? ""} onChange={event => onChange({ ...filters, targetScore: event.target.value ? Number(event.target.value) as 15 | 30 : undefined })}>
          <option value="">Todos</option><option value="15">15 puntos</option><option value="30">30 puntos</option>
        </select>
      </label>
      <label>Estado
        <select aria-label="Estado de mesa" className={controlClass} value={filters.status ?? ""} onChange={event => onChange({ ...filters, status: event.target.value as PublicRoomFilters["status"] || undefined })}>
          <option value="">Todos</option><option value="WAITING">Esperando</option><option value="IN_GAME">En partida</option>
        </select>
      </label>
      <label>Anfitrión
        <input type="search" aria-label="Buscar anfitrión" className={controlClass} maxLength={24} value={filters.host ?? ""} onChange={event => onChange({ ...filters, host: event.target.value })} />
      </label>
    </fieldset>
  );
}
