import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NoirCountdown, NoirEvidence, NoirSecrets, NoirCalendar } from "./noir-interactions";
vi.mock("./launch-analytics",()=>({trackLandingEvent:vi.fn()}));

describe("noir interaction SSR contracts",()=>{
  it("exposes three native lore buttons with named collapsed regions for touch and keyboard activation",()=>{
    const html=renderToStaticMarkup(<NoirEvidence/>);
    expect((html.match(/<button/g)??[])).toHaveLength(3);
    expect((html.match(/aria-expanded="false"/g)??[])).toHaveLength(3);
    for(const id of ["pulperia","renzo","espada"]) {
      expect(html).toContain(`aria-controls="lore-${id}"`);
      expect(html).toMatch(new RegExp(`id="lore-${id}" hidden`));
    }
  });
  it("starts the hidden card in its safe named face-down state with an announcement region",()=>{
    const html=renderToStaticMarkup(<NoirSecrets/>);
    expect(html).toContain('aria-label="Dar vuelta la carta boca abajo"');expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('role="status"');expect(html).not.toContain("ESPADA1");
  });
  it("has deterministic hydration fallback and an actual downloadable UTC calendar",()=>{
    const html=renderToStaticMarkup(<><NoirCountdown/><NoirCalendar/></>);
    expect(html).toContain("—D · —H · —M · —S");expect(html).toContain('aria-live="off"');
    expect(html).toContain('download="liars-truco-01-12-2026.ics"');expect(html).toContain("DTSTART%3A20261201T030000Z");
  });
});
