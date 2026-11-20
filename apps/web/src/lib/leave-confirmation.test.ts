import { afterEach, describe, expect, it, vi } from "vitest";
import { requestLeaveConfirmation, settleLeaveConfirmation, subscribeLeaveConfirmation, isLeaveConfirmationOpen, getConfirmActiveLeave, setConfirmActiveLeave } from "./leave-confirmation";
afterEach(() => vi.unstubAllGlobals());
describe("leave confirmation", () => {
  it("cancels without authorizing leave and deduplicates repeated requests", async () => {
    const notifications: boolean[] = [];
    const unsubscribe = subscribeLeaveConfirmation(() => notifications.push(isLeaveConfirmationOpen()));
    const pending = requestLeaveConfirmation();
    expect(requestLeaveConfirmation()).toBe(pending);
    expect(isLeaveConfirmationOpen()).toBe(true);
    settleLeaveConfirmation(false);
    expect(await pending).toBe(false);
    expect(notifications).toEqual([true, false]);
    unsubscribe();
  });
  it("authorizes only an explicit confirm, once", async () => {
    const pending = requestLeaveConfirmation();
    settleLeaveConfirmation(true); settleLeaveConfirmation(false);
    expect(await pending).toBe(true);
    expect(isLeaveConfirmationOpen()).toBe(false);
  });
  it("defaults to confirmation and persists an explicit opt-out", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } });
    expect(getConfirmActiveLeave()).toBe(true);
    setConfirmActiveLeave(false);
    expect(getConfirmActiveLeave()).toBe(false);
    setConfirmActiveLeave(true);
    expect(getConfirmActiveLeave()).toBe(true);
  });

});
