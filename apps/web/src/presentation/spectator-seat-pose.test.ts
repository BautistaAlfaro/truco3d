import { describe, expect, it } from "vitest";
import { spectatorSeatPose } from "./spectator-seat-pose";
describe("assigned spectator fixed viewpoints",()=>{
 it("clears the host's hat along the sightline to the nearest public card", () => {
  const hostDepth = 1.1;
  const nearCardDepth = 0.34;
  for (const slot of [0, 1, 2] as const) {
   const { position: [, height, depth] } = spectatorSeatPose({hostPlayerId:"h", hostSeat:0, slot}, "2V2");
   const sightlineAtHost = height * (hostDepth - nearCardDepth) / (depth - nearCardDepth);
   expect(sightlineAtHost).toBeGreaterThan(0.75);
  }
 });
 it("provides three distinct fixed positions behind the authorized host, oriented toward the public table",()=>{
  const points=[0,1,2].map(slot=>spectatorSeatPose({hostPlayerId:"h",hostSeat:0,slot:slot as 0|1|2},"2V2"));
  expect(new Set(points.map(p=>p.position.join(","))).size).toBe(3);
  points.forEach(p=>{expect(p.position[2]).toBeGreaterThan(1.21);expect(p.lookAt).toEqual([0,0.12,0]);expect(p.fov).toBe(52);});
 });
 it("maps all player sides and preserves opposite-seat1 in 1v1",()=>{
  expect(spectatorSeatPose({hostPlayerId:"h",hostSeat:1,slot:1},"1V1").position[2]).toBeLessThan(-1.21);
  expect(spectatorSeatPose({hostPlayerId:"h",hostSeat:1,slot:1},"2V2").position[0]).toBeGreaterThan(1.11);
  expect(spectatorSeatPose({hostPlayerId:"h",hostSeat:3,slot:1},"2V2").position[0]).toBeLessThan(-1.11);
 });
});
