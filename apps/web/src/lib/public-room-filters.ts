import type { PublicRoomSummary } from "@liars-truco/shared";

export interface PublicRoomFilters {
  mode?: PublicRoomSummary["mode"];
  targetScore?: PublicRoomSummary["targetScore"];
  status?: PublicRoomSummary["status"];
  host?: string;
}

export function filterPublicRooms(rooms: readonly PublicRoomSummary[], filters: PublicRoomFilters): PublicRoomSummary[] {
  const host = filters.host?.trim().toLocaleLowerCase() ?? "";
  return rooms.filter(room =>
    (!filters.mode || room.mode === filters.mode) &&
    (!filters.targetScore || room.targetScore === filters.targetScore) &&
    (!filters.status || room.status === filters.status) &&
    (!host || room.hostDisplayName.toLocaleLowerCase().includes(host))
  );
}
