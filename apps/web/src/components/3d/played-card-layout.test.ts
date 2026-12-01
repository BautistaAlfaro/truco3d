import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3, Matrix4, Quaternion, Euler } from "three";
import { playedCardRestX } from "./played-card-layout";
const sectors=[[0,0.155,0.04],[0.185,0,0.38],[0,-0.155,-0.04],[-0.185,0,-0.38]];
const offsets=[[0.022,-0.024],[-0.024,-0.020],[-0.022,0.024],[0.024,0.020]];
const rotations=[0,0.30,-0.24];
describe("portrait played-card resting layout",()=>{
 it("keeps every full card inside390x844 across all four sectors and three stack slots",()=>{
  const camera=new PerspectiveCamera(48,390/844,0.01,100);camera.position.set(0,0.5,1);camera.lookAt(0,-0.42,-0.44);camera.updateMatrixWorld();
  for(let sector=0;sector<4;sector++)for(let slot=0;slot<3;slot++){
   const base=sectors[sector];
   const matrix=new Matrix4().compose(new Vector3(playedCardRestX(sector,base[0],390/844)+slot*offsets[sector][0],0.003+slot*0.0045,base[1]+slot*offsets[sector][1]),new Quaternion().setFromEuler(new Euler(0,base[2]+rotations[slot],0)),new Vector3(1,1,1));
   for(const x of [-0.044,0.044])for(const y of [-0.069,0.069]){
    const point=new Vector3(x,y,0).applyEuler(new Euler(-Math.PI/2,0,0)).applyMatrix4(matrix).project(camera);
    const px=(point.x+1)*195,py=(1-point.y)*422;
    expect(px).toBeGreaterThanOrEqual(16);expect(px).toBeLessThanOrEqual(374);
    expect(py).toBeGreaterThan(80);expect(py).toBeLessThan(684);
   }
  }
 });
 it("leaves all desktop and non-lateral sector coordinates unchanged",()=>{
  sectors.forEach((sector,index)=>{
   expect(playedCardRestX(index,sector[0],1920/1080)).toBe(sector[0]);
   expect(playedCardRestX(index,sector[0],0.85)).toBe(sector[0]);
  });
  expect(playedCardRestX(0,0,390/844)).toBe(0);expect(playedCardRestX(2,0,390/844)).toBe(0);
 });
});
