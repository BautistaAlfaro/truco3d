import { describe, expect, it } from "vitest";
import { SignalType } from "@liars-truco/shared";
import { VisualGestureBuffer } from "./visual-gestures";
import { cameraPolicy } from "../presentation/camera-policy";
const context={roomId:"r",matchGeneration:0,roundNumber:1,actors:["a","b","c","d"]};
const event={eventId:"00000000-0000-4000-8000-000000000001",roomId:"r",matchGeneration:0,roundNumber:1,actorPlayerId:"a",gesture:SignalType.WINK,issuedAt:1000,durationMs:1800 as const};
describe("public visual-only gesture lifetime",()=>{
 it("dedupes by event, limits actors, rejects wrong context/expired packets and clears at round reset",()=>{
  const buffer=new VisualGestureBuffer();expect(buffer.receive(event,context,1000)).toBe(true);expect(buffer.receive(event,context,1001)).toBe(false);
  expect(buffer.receive({...event,actorPlayerId:"outsider"},context,1001)).toBe(false);expect(buffer.receive({...event,roundNumber:2},context,1001)).toBe(false);
  expect(Object.keys(buffer.snapshot(2799))).toEqual(["a"]);expect(buffer.snapshot(2800)).toEqual({});expect(buffer.receive(event,context,2800)).toBe(false);
  buffer.receive({...event,eventId:"00000000-0000-4000-8000-000000000002",issuedAt:3000},context,3000);buffer.reset();expect(buffer.snapshot(3000)).toEqual({});
 });
 it("blocks extra private hint payload fields",()=>{const buffer=new VisualGestureBuffer();expect(buffer.receive({...event,cardValue:1},context,1000)).toBe(false);});
});
describe("seated first-person policy",()=>{
 it("ignores alternate presets for players and locks normal/assigned spectator views",()=>{
  expect(cameraPolicy(true,false,false,3)).toEqual({pov:1,fixed:false});expect(cameraPolicy(false,true,true,3)).toEqual({pov:1,fixed:true});expect(cameraPolicy(false,true,false,2)).toEqual({pov:1,fixed:true});expect(cameraPolicy(false,false,false,2)).toEqual({pov:2,fixed:false});
 });
});
