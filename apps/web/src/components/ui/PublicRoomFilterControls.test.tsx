import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicRoomFilterControls } from "./PublicRoomFilterControls";

describe("public room filter controls", () => {
  it("renders labeled native controls and controlled values for server rendering", () => {
    const html = renderToStaticMarkup(<PublicRoomFilterControls filters={{ mode: "2V2", targetScore: 30, status: "IN_GAME", host: "Ana" }} onChange={() => {}} />);
    for (const name of ["Modo de mesa", "Puntaje de mesa", "Estado de mesa", "Buscar anfitrión"]) {
      expect(html).toContain(`aria-label="${name}"`);
    }
    expect(html.match(/<select /g)).toHaveLength(3);
    expect(html).toContain('type="search"');
    expect(html).toContain('value="Ana"');
    expect(html).toContain('value="2V2" selected=""');
    expect(html).toContain('value="30" selected=""');
    expect(html).toContain('value="IN_GAME" selected=""');
    expect(html).toContain("focus-visible:outline");
  });
});
