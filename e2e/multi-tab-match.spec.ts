import { expect, test, type Page } from "@playwright/test";

interface SanitizedCard {
  id: string;
  suit: string;
  value: number;
}

interface SanitizedPlayer {
  id: string;
  displayName: string;
  teamId: string;
  seat: number;
  cardCount: number;
  myHand?: unknown;
  hand?: unknown;
  cards?: unknown;
}

interface GameStateFrame {
  roomId: string;
  phase: string;
  currentTurnPlayerId: string | null;
  myHand: SanitizedCard[];
  players: SanitizedPlayer[];
  envido: {
    status: string;
    calls: string[];
    callerPlayerId: string | null;
    pointsAtStake: number;
  };
  truco: {
    level: string;
    status: string;
  };
  availableActions: {
    canPlayCard: boolean;
    playableCardIds: string[];
    canCallEnvido: boolean;
    canCallTruco: boolean;
    canAcceptCall: boolean;
    canRejectCall: boolean;
  };
}

interface TabDiagnostics {
  consoleErrors: string[];
  pageErrors: string[];
  serverErrors: string[];
  latestState: GameStateFrame | null;
}

function attachTabMonitors(page: Page): TabDiagnostics {
  const diag: TabDiagnostics = {
    consoleErrors: [],
    pageErrors: [],
    serverErrors: [],
    latestState: null
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      diag.consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    diag.pageErrors.push(err.message);
  });

  page.on("response", (res) => {
    if (res.status() >= 500) {
      diag.serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  page.on("websocket", (ws) => {
    ws.on("framereceived", (frame) => {
      if (typeof frame.payload !== "string") return;
      // Engine.IO / Socket.io event packet prefix: 42["event_name", payload]
      if (!frame.payload.startsWith("42")) return;
      try {
        const parsed = JSON.parse(frame.payload.slice(2)) as [string, unknown];
        if (parsed[0] === "game_state_updated" && parsed[1] && typeof parsed[1] === "object") {
          diag.latestState = parsed[1] as GameStateFrame;
        }
      } catch {
        // Ignore non-JSON or malformed frames
      }
    });
  });

  return diag;
}

async function dismissSoftGateIfPresent(page: Page): Promise<void> {
  const guestContinue = page.getByRole("button", { name: /Seguir como invitado/i });
  try {
    await guestContinue.waitFor({ state: "visible", timeout: 1200 });
    await guestContinue.click();
  } catch {
    // Soft Gate modal not active or already bypassed
  }
}

function assertNoOpponentCardLeaks(view: GameStateFrame, localName: string): void {
  expect(view.myHand).toHaveLength(3);
  for (const card of view.myHand) {
    expect(typeof card.id).toBe("string");
    expect(typeof card.suit).toBe("string");
    expect(typeof card.value).toBe("number");
  }

  expect(view.players).toHaveLength(2);
  for (const player of view.players) {
    expect(player.cardCount).toBe(3);
    expect("myHand" in player).toBe(false);
    expect("hand" in player).toBe(false);
    expect("cards" in player).toBe(false);
  }

  const localPlayer = view.players.find((p) => p.displayName === localName);
  expect(localPlayer).toBeDefined();
}

test.describe("LT-113 Multi-Tab 1v1 Match E2E", () => {
  test("two isolated players create, join, start 1v1 match, verify private hands, and sync Envido call", async ({
    browser
  }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    const diag1 = attachTabMonitors(page1);
    const diag2 = attachTabMonitors(page2);

    try {
      // 1. Both tabs open /jugar and connect to the Socket.io server
      await Promise.all([page1.goto("/jugar"), page2.goto("/jugar")]);

      await Promise.all([
        expect(page1.getByText(/EN LÍNEA/i)).toBeVisible({ timeout: 25_000 }),
        expect(page2.getByText(/EN LÍNEA/i)).toBeVisible({ timeout: 25_000 })
      ]);

      // 2. Player 1 ("Mateo") creates a 1V1 match to 15 points
      await page1.locator("#pulperia-alias").fill("Mateo");
      await page1.getByRole("button", { name: /Crear Sala/i }).click();
      await dismissSoftGateIfPresent(page1);

      await expect(page1.getByText(/Crear Sala Privada/i)).toBeVisible();
      await page1.getByRole("radio", { name: /1v1 Mano a Mano/i }).click();
      await page1.getByRole("radio", { name: /A 15 Puntos/i }).click();
      await page1.getByRole("button", { name: /Abrir Sala Multijugador/i }).click();

      const waitingRoom1 = page1.locator('section[aria-label="Sala de Espera"]');
      await expect(waitingRoom1).toBeVisible();

      const roomCodeText = await waitingRoom1
        .locator('button[title="Copiar código de sala"] span')
        .nth(1)
        .innerText();
      const roomCode = roomCodeText.trim().toUpperCase();
      expect(roomCode).toMatch(/^[A-Z0-9]{4,8}$/);

      // 3. Player 2 ("Renzo") joins the room using the room code
      await page2.locator("#pulperia-alias").fill("Renzo");
      await page2.getByRole("button", { name: /^Unirse$/i }).click();
      await page2.locator("#pulperia-room-code").fill(roomCode);
      await page2.getByRole("button", { name: /Sentarse en la Mesa/i }).click();

      const waitingRoom2 = page2.locator('section[aria-label="Sala de Espera"]');
      await expect(waitingRoom2).toBeVisible();
      await expect(waitingRoom2.getByText("2/2 Sentados")).toBeVisible();
      await expect(waitingRoom1.getByText("2/2 Sentados")).toBeVisible();
      await expect(waitingRoom1.getByText("Renzo")).toBeVisible();
      await expect(waitingRoom2.getByText("Mateo")).toBeVisible();

      // 4. Both players ready up -> match transitions to PLAYING_HAND
      await page1.getByRole("button", { name: /Listo \/ Iniciar Partida/i }).click();
      await page2.getByRole("button", { name: /Listo \/ Iniciar Partida/i }).click();

      const scoreboard1 = page1.locator('aside[aria-label="Tanteador de la Partida"]');
      const scoreboard2 = page2.locator('aside[aria-label="Tanteador de la Partida"]');
      await expect(scoreboard1).toBeVisible({ timeout: 20_000 });
      await expect(scoreboard2).toBeVisible({ timeout: 20_000 });

      const radialTrigger1 = page1.getByRole("button", { name: /Abrir menú de acciones/i });
      const radialTrigger2 = page2.getByRole("button", { name: /Abrir menú de acciones/i });
      await expect(radialTrigger1).toBeVisible();
      await expect(radialTrigger2).toBeVisible();

      // 5. Verify both tabs received PLAYING_HAND state with 3 private cards and zero opponent leaks
      await expect
        .poll(() => diag1.latestState?.phase)
        .toBe("PLAYING_HAND");
      await expect
        .poll(() => diag2.latestState?.phase)
        .toBe("PLAYING_HAND");

      const view1 = diag1.latestState!;
      const view2 = diag2.latestState!;
      assertNoOpponentCardLeaks(view1, "Mateo");
      assertNoOpponentCardLeaks(view2, "Renzo");

      // Each player's 3 dealt cards must be strictly distinct from the opponent's 3 cards
      const hand1Ids = new Set(view1.myHand.map((c) => c.id));
      for (const card of view2.myHand) {
        expect(hand1Ids.has(card.id)).toBe(false);
      }

      // 6. Active player calls Envido via keyboard shortcut [E] or RadialActionMenu and both tabs sync
      const player1IsTurn = view1.availableActions.canCallEnvido;
      const activePage = player1IsTurn ? page1 : page2;
      const responderPage = player1IsTurn ? page2 : page1;
      const activeScoreboard = player1IsTurn ? scoreboard1 : scoreboard2;
      const responderScoreboard = player1IsTurn ? scoreboard2 : scoreboard1;

      await expect(activeScoreboard.getByText(/Tu turno/i)).toBeVisible();

      // Open radial menu -> Cantar -> Envido
      await activePage.getByRole("button", { name: /Abrir menú de acciones/i }).click();
      const radialSvg = activePage.locator('svg[aria-label="Menú radial de acciones del Truco"]');
      await radialSvg.locator("g.cursor-pointer").filter({ hasText: "Cantar" }).first().click();
      await radialSvg.locator("g.cursor-pointer").filter({ hasText: /^Envido/ }).first().click();

      // Both tabs reflect pending Envido call, and responder sees ¡Quiero! / No Quiero
      await expect(activeScoreboard.getByText(/Envido · Pendiente/i)).toBeVisible();
      await expect(responderScoreboard.getByText(/Envido · Pendiente/i)).toBeVisible();

      const acceptBtn = responderPage.getByRole("button", { name: /¡Quiero!/i });
      const rejectBtn = responderPage.getByRole("button", { name: /No Quiero/i });
      await expect(acceptBtn).toBeVisible();
      await expect(rejectBtn).toBeVisible();
      await acceptBtn.click();

      // Both tabs observe resolved Envido state and score / badge update
      await expect(activeScoreboard.getByText(/Envido (Nos|Ellos)/i)).toBeVisible();
      await expect(responderScoreboard.getByText(/Envido (Nos|Ellos)/i)).toBeVisible();

      // 7. Zero console errors, page errors, or HTTP 5xx failures
      expect(diag1.consoleErrors).toEqual([]);
      expect(diag2.consoleErrors).toEqual([]);
      expect(diag1.pageErrors).toEqual([]);
      expect(diag2.pageErrors).toEqual([]);
      expect(diag1.serverErrors).toEqual([]);
      expect(diag2.serverErrors).toEqual([]);
    } finally {
      await context1.close();
      await context2.close();
    }
  });
});
