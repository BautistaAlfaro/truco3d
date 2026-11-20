import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SpectatorRoster } from "./SpectatorRoster";
const state = vi.hoisted(() => ({ spectatorRoster: { roomId: "r", spectators: [{ id: "spec1", displayName: "Observer <script>" }] } }));
vi.mock("../../store/game-store", () => ({ useGameStore: (selector: (value: typeof state) => unknown) => selector(state) }));
describe("active spectator roster", () => {
  it("renders a named native disclosure with escaped spectator names", () => {
    const html = renderToStaticMarkup(<SpectatorRoster />);
    expect(html).toContain("<details");
    expect(html).toContain("<summary");
    expect(html).toContain("Espectadores (1)");
    expect(html).toContain('aria-label="Espectadores activos"');
    expect(html).toContain("Observer &lt;script&gt;");
    expect(html).not.toContain("<script>");
  });
  it("shows explicit empty state after cleanup", () => {
    state.spectatorRoster.spectators = [];
    const html = renderToStaticMarkup(<SpectatorRoster />);
    expect(html).toContain("Espectadores (0)");
    expect(html).toContain("Nadie está mirando todavía.");
  });
});
