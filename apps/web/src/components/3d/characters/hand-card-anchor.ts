import * as THREE from "three";

export interface HandCardAnchor {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
}

/** Preserve the seated card placement before letting the animated hand carry it. */
export const getHandCardAnchor = (
  seatGroup: THREE.Object3D,
  handBone: THREE.Bone,
  seatPosition: readonly [number, number, number],
  seatRotation: readonly [number, number, number]
): HandCardAnchor => {
  seatGroup.updateWorldMatrix(true, false);
  handBone.updateWorldMatrix(true, false);

  const desiredWorld = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(...seatRotation))
    .setPosition(...seatPosition)
    .premultiply(seatGroup.matrixWorld);
  const handLocal = new THREE.Matrix4()
    .copy(handBone.matrixWorld)
    .invert()
    .multiply(desiredWorld);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  handLocal.decompose(position, quaternion, scale);

  return {
    position: position.toArray() as [number, number, number],
    quaternion: quaternion.toArray() as [number, number, number, number],
    scale: scale.toArray() as [number, number, number]
  };
};
