import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FlorPanel } from "./FlorPanel";
const fixture = vi.hoisted(() => ({ gameState: { flor: { status: "DECLARING", stage: "FLOR", checkedPlayerIds: [], declaredPlayerIds: [], pointsAtStake: 0 }, players: [{}, {}], availableActions: { canCallFlor: true, canPassFlor: false, canCallContraflor: false, canCallContraflorAlResto: false, canAcceptCall: false, canRejectCall: false } } }));
vi.mock("../../store/game-store", () => ({ useGameStore: (selector: (state: typeof fixture) => unknown) => selector(fixture) }));
vi.mock("../../network/socket-client", () => ({ socketClient: { sendAction: vi.fn() } }));
describe("Flor response controls SSR", () => {
    it("names truthful declaration and no-Flor controls separately", () => {
        let html = renderToStaticMarkup(<FlorPanel />);
        expect(html).toContain("Cantos de Flor");
        expect(html).toContain(">Flor</button>");
        expect(html).not.toContain(">Sin Flor</button>");
        fixture.gameState.availableActions.canCallFlor = false;
        fixture.gameState.availableActions.canPassFlor = true;
        html = renderToStaticMarkup(<FlorPanel />);
        expect(html).toContain(">Sin Flor</button>");
        expect(html).not.toContain(">Flor</button>");
    });
    it("makes house scoring and response choices explicit without inventing hidden eligible players", () => {
        fixture.gameState.flor.status = "PENDING_RESPONSE";
        fixture.gameState.availableActions.canPassFlor = false;
        fixture.gameState.availableActions.canCallContraflor = true;
        fixture.gameState.availableActions.canCallContraflorAlResto = true;
        fixture.gameState.availableActions.canAcceptCall = true;
        fixture.gameState.availableActions.canRejectCall = true;
        const html = renderToStaticMarkup(<FlorPanel />);
        expect(html).toContain("Con Flor quiero");
        expect(html).toContain("Con Flor me achico");
        expect(html).toContain("Contraflor al resto");
        expect(html).toContain("mismo pozo");
        expect(html).toContain("siempre paga 4");
    });
});
