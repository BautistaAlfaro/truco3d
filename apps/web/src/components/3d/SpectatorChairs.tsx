"use client";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";
import { spectatorSeatPose } from "../../presentation/spectator-seat-pose";

export function SpectatorChairs() {
  const state=useGameStore(store=>store.gameState);
  const playerId=useGameStore(store=>store.playerId);
  const mesh=useRef<THREE.InstancedMesh>(null);
  const matrices=useMemo(()=>{
    if(!state)return [];
    const result:THREE.Matrix4[]=[];
    const local=state.players.find(player=>player.id===playerId);
    const transform=new THREE.Object3D();
    for(const player of state.players)for(const slot of [0,1,2] as const){
      const visualSeat=local ? (state.config.mode==="1V1" ? (player.id===local.id?0:1) : (player.seat-local.seat+4)%4) : player.seat;
      const pose=spectatorSeatPose({hostPlayerId:player.id,hostSeat:visualSeat,slot},state.config.mode);
      const [x,,z]=pose.position;
      const sector=state.config.mode==="1V1"?(visualSeat===0?0:2):visualSeat;
      const rotation=sector*Math.PI/2;
      const parts=[[0,-0.42,0,0.32,0.05,0.32],[0,-0.16,0.15,0.32,0.48,0.045],[-0.13,-0.65,-0.13,0.04,0.42,0.04],[0.13,-0.65,-0.13,0.04,0.42,0.04],[-0.13,-0.65,0.13,0.04,0.42,0.04],[0.13,-0.65,0.13,0.04,0.42,0.04]];
      for(const [px,y,pz,sx,sy,sz] of parts){
        transform.position.set(x+px*Math.cos(rotation)+pz*Math.sin(rotation),y,z-px*Math.sin(rotation)+pz*Math.cos(rotation));
        transform.rotation.set(0,rotation,0);transform.scale.set(sx,sy,sz);transform.updateMatrix();result.push(transform.matrix.clone());
      }
    }
    return result;
  },[state?.players,state?.config.mode,playerId]);
  useLayoutEffect(()=>{if(!mesh.current)return;matrices.forEach((matrix,index)=>mesh.current!.setMatrixAt(index,matrix));mesh.current.instanceMatrix.needsUpdate=true;mesh.current.computeBoundingSphere();},[matrices]);
  if(matrices.length===0)return null;
  return <instancedMesh ref={mesh} args={[undefined,undefined,matrices.length]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#39271c" roughness={0.9}/></instancedMesh>;
}
