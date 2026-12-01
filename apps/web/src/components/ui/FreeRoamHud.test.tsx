import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameStore } from "../../store/game-store";
import { socketClient } from "../../network/socket-client";
import { FreeRoamHud } from "./FreeRoamHud";

vi.mock("../../store/game-store", async () => {
  const actual = await vi.importActual<typeof import("../../store/game-store")>(
    "../../store/game-store"
  );
  const hookedStore = Object.assign(
    <T,>(selector: (state: ReturnType<typeof actual.useGameStore.getState>) => T): T =>
      selector(actual.useGameStore.getState()),
    actual.useGameStore
  );
  return { ...actual, useGameStore: hookedStore };
});

describe("FreeRoamHud (LT-174 / LT-175)", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useGameStore.setState({
      displayName: "El Gaucho",
      freeRoamMode: true,
      hallSnapshot: {
        generatedAt: Date.now(),
        totalActiveTables: 2,
        totalOnlinePlayers: 5,
        tables: [
          {
            roomId: "room-open",
            code: "OPEN",
            status: "WAITING",
            mode: "2V2",
            targetScore: 15,
            playerCount: 2,
            maxPlayers: 4,
            spectatorCount: 1,
            scores: { team_a: 0, team_b: 0 },
            phase: "LOBBY",
            roundNumber: 0,
            seats: [
              { seat: 0, displayName: "Ana", teamId: "team_a", characterId: "el_zorro", isBot: false, connected: true },
              { seat: 1, displayName: "Beto", teamId: "team_b", characterId: "el_chancho", isBot: false, connected: true }
            ],
            createdAt: Date.now()
          },
          {
            roomId: "room-vip",
            code: "VIP1",
            status: "IN_GAME",
            mode: "1V1",
            targetScore: 30,
            playerCount: 2,
            maxPlayers: 2,
            spectatorCount: 0,
            scores: { team_a: 18, team_b: 12 },
            phase: "PLAYING_HAND",
            roundNumber: 4,
            seats: [
              { seat: 0, displayName: "Renzo", teamId: "team_a", characterId: "don_renzo", isBot: true, connected: true },
              { seat: 1, displayName: "Turca", teamId: "team_b", characterId: "la_turca", isBot: true, connected: true }
            ],
            createdAt: Date.now() - 5000
          }
        ]
      },
      hallPulses: [
        {
          pulseId: "pulse-1",
          roomId: "room-vip",
          code: "VIP1",
          type: "TRUCO_CALLED",
          actorSeat: 0,
          actorName: "Renzo",
          label: "¡Truco!",
          timestamp: Date.now()
        }
      ],
      hallChatMessages: [
        {
          id: "msg-1",
          senderName: "Cantinero",
          text: "Buenas noches, pasen al mostrador.",
          barSeatIndex: 1,
          timestamp: Date.now()
        }
      ]
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders hall status, quick-jump buttons, and proximity prompt cleanly", () => {
    useGameStore.getState().setNearestHallPrompt({
      key: "station:PIZARRA_TORNEOS",
      kind: "STATION",
      label: "La Pizarra de Tiza",
      stationId: "PIZARRA_TORNEOS"
    });

    const html = renderToStaticMarkup(<FreeRoamHud />);
    expect(html).toContain("2 mesas activas");
    expect(html).toContain("5 parroquianos");
    expect(html).toContain("quick-jump-MOSTRADOR");
    expect(html).toContain("quick-jump-PIZARRA_TORNEOS");
    expect(html).toContain("quick-jump-MESA_MAESTRO");
    expect(html).toContain("quick-jump-CUADRO_HONOR");
    expect(html).toContain("quick-jump-EL_RESERVADO");
    expect(html).toContain("proximity-interact-btn");
    expect(html).toContain("La Pizarra de Tiza");
  });

  it("renders interactive station modals including non-monetary VIP rules", () => {
    useGameStore.getState().setActiveStation("EL_RESERVADO");
    const vipHtml = renderToStaticMarkup(<FreeRoamHud />);
    expect(vipHtml).toContain("station-modal-EL_RESERVADO");
    expect(vipHtml).toContain("sin apuestas reales");
    expect(vipHtml).toContain("Mesa VIP1");

    useGameStore.getState().setActiveStation("CUADRO_HONOR");
    const honorHtml = renderToStaticMarkup(<FreeRoamHud />);
    expect(honorHtml).toContain("station-modal-CUADRO_HONOR");
    expect(honorHtml).toContain("¡Truco!");

    useGameStore.getState().setActiveStation("MESA_MAESTRO");
    const maestroHtml = renderToStaticMarkup(<FreeRoamHud />);
    expect(maestroHtml).toContain("Jugar Mano Guiada");
  });

  it("renders barstool social chat drawer and table inspector join/spectate actions", () => {
    useGameStore.getState().setActiveBarSeat(4);
    const barHtml = renderToStaticMarkup(<FreeRoamHud />);
    expect(barHtml).toContain("bar-chat-panel");
    expect(barHtml).toContain("Banqueta #5");
    expect(barHtml).toContain("Cantinero");
    expect(barHtml).toContain("Buenas noches, pasen al mostrador.");

    useGameStore.getState().setInspectedTableRoomId("room-open");
    const tableHtml = renderToStaticMarkup(<FreeRoamHud />);
    expect(tableHtml).toContain("table-inspector-modal");
    expect(tableHtml).toContain("Mesa OPEN");
    expect(tableHtml).toContain("Unirse");
    expect(tableHtml).toContain("Espectar");
  });

  it("exits free-roam state and preserves LT-152BIS when entering a match", () => {
    const subSpy = vi.spyOn(socketClient, "subscribeHall").mockResolvedValue(null);

    useGameStore.getState().setActiveBarSeat(2);
    useGameStore.getState().exitFreeRoam();
    expect(useGameStore.getState().freeRoamMode).toBe(false);
    expect(useGameStore.getState().activeBarSeat).toBeNull();

    // Entering a session automatically clears free-roam state
    useGameStore.getState().setFreeRoamMode(true);
    useGameStore.getState().setActiveStation("MOSTRADOR");
    useGameStore.getState().setSession({
      sessionToken: "tok",
      playerId: "p1",
      displayName: "El Gaucho",
      roomId: "r1",
      roomCode: "ABCD",
      teamId: "team_a",
      seat: 0
    });
    expect(useGameStore.getState().freeRoamMode).toBe(false);
    expect(useGameStore.getState().activeStation).toBeNull();
    expect(subSpy).not.toThrow;
  });
});
