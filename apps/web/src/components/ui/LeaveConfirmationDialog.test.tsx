import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LeaveConfirmationDialog } from "./LeaveConfirmationDialog";
vi.mock("../../network/socket-client", () => ({ socketClient: { leaveRoom: vi.fn() } }));
describe("leave confirmation dialog", () => {
  it("uses native modal semantics and puts the safe cancel action first", () => {
    const html = renderToStaticMarkup(<LeaveConfirmationDialog />);
    expect(html).toContain("<dialog");
    expect(html).toContain('aria-labelledby="leave-confirm-title"');
    expect(html).toContain('aria-describedby="leave-confirm-description"');
    expect(html).toContain("servidor registrará un abandono");
    expect(html.indexOf("Seguir jugando")).toBeLessThan(html.indexOf("Sí, abandonar"));
  });
});
