import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide, Raycaster, PerspectiveCamera, Vector3 } from "three";
import { ordinaryObserverPose } from "./camera-policy";
describe("ordinary spectator fixed observer",()=>{
 it("never replaces a seated player or an assigned LT118 seat",()=>{
  expect(ordinaryObserverPose(true,false,false)).toBeNull();
  expect(ordinaryObserverPose(false,true,true)).toBeNull();
  expect(ordinaryObserverPose(false,false,false)).toBeNull();
  expect(ordinaryObserverPose(false,true,false)).not.toBeNull();
 });
 it("frames the entire0.3m played-card region at390x844 and clears the south avatar",()=>{
  const pose=ordinaryObserverPose(false,true,false)!;
  const camera=new PerspectiveCamera(pose.fov,390/844,0.01,100);camera.position.fromArray(pose.position);camera.lookAt(...pose.lookAt);camera.updateMatrixWorld();
  for(let step=0;step<360;step++){
   const angle=step*Math.PI/180;
   const point=new Vector3(Math.cos(angle)*0.3,0,Math.sin(angle)*0.3).project(camera);
   const x=(point.x+1)*195,y=(1-point.y)*422;
   expect(x).toBeGreaterThan(16);expect(x).toBeLessThan(374);
   expect(y).toBeGreaterThan(80);expect(y).toBeLessThan(684);
  }
  // Closest resting card sightline passes above the south character rather than through its head.
  const fraction=(pose.position[2]-1.21)/(pose.position[2]-0.155);
  const clearanceY=pose.position[1]*(1-fraction);
  expect(clearanceY).toBeGreaterThan(0.90);
 });
 it("keeps every played-region sightline below the actual room roof, unlike the rejected high pose",()=>{
  const bytes=readFileSync(new URL("../../public/models/pulperia_noir.glb",import.meta.url));
  const jsonLength=bytes.readUInt32LE(12),binaryOffset=28+jsonLength;
  const model: {nodes:{name:string;mesh?:number;matrix?:number[];translation?:number[];rotation?:number[];scale?:number[]}[];meshes:{primitives:{attributes:{POSITION:number};indices?:number}[]}[];accessors:{bufferView:number;byteOffset?:number;componentType:number;type:string;count:number}[];bufferViews:{byteOffset?:number;byteStride?:number}[]}=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
  const read=(id:number)=>{
   const accessor=model.accessors[id],view=model.bufferViews[accessor.bufferView],dimension=accessor.type==="VEC3"?3:1;
   const size=accessor.componentType===5121?1:accessor.componentType===5123?2:4;
   const values:number[]=[];
   for(let index=0;index<accessor.count;index++)for(let component=0;component<dimension;component++){
    const offset=binaryOffset+(view.byteOffset??0)+(accessor.byteOffset??0)+index*(view.byteStride??dimension*size)+component*size;
    values.push(accessor.componentType===5126?bytes.readFloatLE(offset):size===1?bytes.readUInt8(offset):size===2?bytes.readUInt16LE(offset):bytes.readUInt32LE(offset));
   }
   return values;
  };
  const material=new MeshBasicMaterial({side:DoubleSide}),meshes:Mesh[]=[];
  for(const node of model.nodes){if(node.mesh===undefined)continue;
   // The actual environment is loaded at identity; fail rather than silently ignore new asset transforms.
   expect(node.matrix).toBeUndefined();expect(node.translation).toBeUndefined();expect(node.rotation).toBeUndefined();expect(node.scale).toBeUndefined();
   for(const primitive of model.meshes[node.mesh].primitives){
    const geometry=new BufferGeometry();geometry.setAttribute("position",new Float32BufferAttribute(read(primitive.attributes.POSITION),3));
    if(primitive.indices!==undefined)geometry.setIndex(read(primitive.indices));
    const mesh=new Mesh(geometry,material);mesh.name=node.name;meshes.push(mesh);
   }
  }
  const blocked=(position:readonly number[])=>{let hits=0;
   for(const x of [-0.25,0,0.25])for(const z of [-0.25,0,0.25]){
    const origin=new Vector3(...position),direction=new Vector3(x,0.01,z).sub(origin);
    const ray=new Raycaster(origin,direction.clone().normalize(),0,direction.length()-0.02);
    if(ray.intersectObjects(meshes,false).length)hits++;
   }return hits;
  };
  try {expect(blocked([0,4.5,4.5])).toBe(9);expect(blocked(ordinaryObserverPose(false,true,false)!.position)).toBe(0);}
  finally {meshes.forEach(mesh=>mesh.geometry.dispose());material.dispose();}
 });

});
