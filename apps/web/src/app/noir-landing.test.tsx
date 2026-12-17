import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import LandingPage from "./page";
vi.mock("./LandingSceneBackground",()=>({LandingSceneBackground:()=> <div data-background="existing-3d"/>}));
beforeAll(()=>vi.stubGlobal("React",React));afterAll(()=>vi.unstubAllGlobals());
describe("noir editorial landing SSR",()=>{
  it("renders four editorial blocks, clear game access and real promotional media without fabricated duration",()=>{
    const html=renderToStaticMarkup(<LandingPage/>);
    expect((html.match(/data-noir-block=/g)??[])).toHaveLength(4);
    expect(html).toContain('href="/jugar"');expect(html).toContain("Pedir asiento");
    expect(html).toContain("La evidencia.");expect(html).toContain("Reservá tu asiento.");
    expect((html.match(/class="noir-plate noir-plate-/g)??[])).toHaveLength(3);
    expect(html).toContain("Leer historia +");expect(html).toContain(".ics");
    expect(html).toContain("VER ADELANTO CINEMATOGRÁFICO [00:48]");
    expect(html).not.toContain("/launch/trailer.mp4");
    expect(html).not.toContain("marquee");expect(html).not.toContain("fl-clock-unit");
    expect(html).toContain("versión final");expect(html).toContain("aria-pressed=\"false\"");
  });
});
