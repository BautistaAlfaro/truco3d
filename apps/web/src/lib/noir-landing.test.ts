import { describe, expect, it } from "vitest";
import { LAUNCH_AT, launchCountdown, launchCalendar, advanceLandingSecret, debugTelemetryEnabled } from "./noir-landing";
describe("noir landing deterministic helpers",()=>{
 it("formats one-line countdown, clamps past release and shares Argentina midnight UTC instant",()=>{
  expect(new Date(LAUNCH_AT).toISOString()).toBe("2026-12-01T03:00:00.000Z");
  expect(launchCountdown(LAUNCH_AT-(12*86400+23*3600+23*60+49)*1000)).toBe("12D · 23H · 23M · 49S");
  expect(launchCountdown(LAUNCH_AT+1000)).toBe("00D · 00H · 00M · 00S");
 });
 it("generates UTC ICS without a floating timezone or invented confirmed opening",()=>{
  const ics=launchCalendar();expect(ics).toContain("DTSTART:20261201T030000Z\r\n");expect(ics).toContain("DTEND:20261201T040000Z\r\n");
  expect(ics).toContain("STATUS:TENTATIVE");expect(ics).toContain("BEGIN:VCALENDAR");expect(ics).toContain("VERSION:2.0");
  expect(ics.split("\r\n").every(line=>new TextEncoder().encode(line).length<=75)).toBe(true);
 });
 it("detects bounded typed secrets, expires partial input and clears when editing/modal blocks",()=>{
  let state={buffer:"",at:0};let match:string|null=null;
  for(const key of "truco") {const result=advanceLandingSecret(state,key,100,false);state=result.state;match=result.match;}
  expect(match).toBe("truco");expect(state.buffer).toBe("");
  expect(advanceLandingSecret({buffer:"truc",at:0},"o",2000,false).match).toBeNull();
  expect(advanceLandingSecret({buffer:"truc",at:100},"o",101,true).state.buffer).toBe("");
  expect(advanceLandingSecret({buffer:"truc",at:100},"Enter",101,false).match).toBeNull();
 });
 it("only enables telemetry on explicit debug=1",()=>{
  expect(debugTelemetryEnabled("?debug=1")).toBe(true);expect(debugTelemetryEnabled("?debug=true")).toBe(false);expect(debugTelemetryEnabled("")).toBe(false);
 });
});
