import { PerspectiveCamera, Vector3, Matrix4, Quaternion, Euler } from "three";
import { describe, expect, it } from "vitest";
import { cameraPolicy, firstPersonLookHeight, responsiveHandFraming, seatedLookAlpha } from "./camera-policy";
describe("forward first-person framing", () => {
 it("starts at the seated target even on a zero-delta frame, then smooths intentional turns", () => {
  expect(seatedLookAlpha(null, "A", 0)).toBe(1);
  expect(seatedLookAlpha("A", "B", 0.016)).toBe(1);
  expect(seatedLookAlpha("A", "A", 0.016)).toBeCloseTo(1 - Math.exp(-7.5 * 0.016));
 });
 it("lowers only normal seated gaze, preserving intentional face discovery and fixed observer pose", () => {
  expect(firstPersonLookHeight(1,1,false)).toBe(-0.70);
  expect(firstPersonLookHeight(1,0,false)).toBe(0.22);
  expect(firstPersonLookHeight(1,2,false)).toBe(0.22);
  expect(firstPersonLookHeight(0,1,false)).toBe(0.24);
  expect(firstPersonLookHeight(2,1,false)).toBeCloseTo(-0.90);
  expect(firstPersonLookHeight(1,1,true)).toBe(-0.08);
 });
 it("orders vertical gaze monotonically from down through forward to up", () => {
  const down = firstPersonLookHeight(2,1,false);
  const forward = firstPersonLookHeight(1,1,false);
  const up = firstPersonLookHeight(0,1,false);
  expect(down).toBeLessThan(forward);
  expect(forward).toBeLessThan(up);
 });
 it("locks seated and spectator policies to POV 1", () => {
  expect(cameraPolicy(true, false, false, 3)).toEqual({ pov: 1, fixed: false });
  expect(cameraPolicy(false, true, false, 2)).toEqual({ pov: 1, fixed: true });
  expect(cameraPolicy(false, false, false, 3)).toEqual({ pov: 3, fixed: false });
 });

});


describe("viewport-aware face exclusion candidate", () => {
 it.each([[1920,1080,-0.70],[390,844,-0.42]])("keeps a downward forward frustum at %ix%i", (width,height,expected) => {
  const forward=firstPersonLookHeight(1,1,false,width/height);
  expect(forward).toBe(expected);
  expect(firstPersonLookHeight(2,1,false,width/height)).toBeLessThan(forward);
  expect(firstPersonLookHeight(0,1,false,width/height)).toBeGreaterThan(forward);
  expect(firstPersonLookHeight(1,0,false,width/height)).toBe(0.22);
  expect(firstPersonLookHeight(1,2,false,width/height)).toBe(0.22);
  expect(firstPersonLookHeight(1,1,true,width/height)).toBe(-0.08);
 });
});


describe("responsive hand safe area", () => {
 it.each([[1920,1080],[390,844]])("leaves the nearest resting card above the fan at %ix%i", (width,height) => {
  const camera = new PerspectiveCamera(48, width / height, 0.01, 100);
  camera.position.set(0, 0.5, 1);
  camera.lookAt(0, firstPersonLookHeight(1, 1, false, width / height), -0.44);
  camera.updateMatrixWorld();
  const hand = responsiveHandFraming(width, height);
  const fanTop = new Vector3(0, 0.069 * hand.scale, 0)
   .applyEuler(new Euler(hand.rotationX, 0, 0))
   .add(new Vector3(hand.x, hand.y, hand.z)).project(camera);
  const nearEdge = new Vector3(0, 0.003, 0.155 + 0.069 + 0.002).project(camera);
  expect((nearEdge.y - fanTop.y) * height / 2).toBeGreaterThan(8);
 });
 it.each([[1920,1080],[390,844]])("fits all three hovered-size cards inside %ix%i above bottom controls", (width,height) => {
  const hand=responsiveHandFraming(width,height);
  const camera=new PerspectiveCamera(48,width/height,0.01,100);
  camera.position.set(0,0.5,1);camera.lookAt(0,firstPersonLookHeight(1,1,false,width/height),-0.44);camera.updateMatrixWorld();
  const matrix=new Matrix4().compose(new Vector3(hand.x,hand.y,hand.z),new Quaternion().setFromEuler(new Euler(hand.rotationX,0,0)),new Vector3(hand.scale,hand.scale,hand.scale));
  for(let offset=-1;offset<=1;offset++) {
   const fan=new Matrix4().compose(new Vector3(offset*0.044,-Math.abs(offset)*0.011,offset*0.0024),new Quaternion().setFromEuler(new Euler(0,offset*0.03,-offset*0.175)),new Vector3(1.05,1.05,1.05));
   for(const x of [-0.044,0.044]) for(const y of [-0.069,0.069]) {
    const point=new Vector3(x,y,0).applyMatrix4(fan).applyMatrix4(matrix).project(camera);
    const px=(point.x+1)*width/2,py=(1-point.y)*height/2;
    expect(px).toBeGreaterThanOrEqual(16);expect(px).toBeLessThanOrEqual(width-16);
    expect(py).toBeGreaterThan(80);expect(py).toBeLessThan(height-160);
   }
  }
 });
});
