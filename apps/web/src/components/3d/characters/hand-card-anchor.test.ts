import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { getHandCardAnchor } from "./hand-card-anchor";

const expectClose = (actual: THREE.Vector3, expected: THREE.Vector3) => {
  expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
};

describe("getHandCardAnchor", () => {
  it("preserves the card fan's seat-space placement when parented to a hand bone", () => {
    const seat = new THREE.Group();
    seat.position.set(1.11, -0.66, 0);
    seat.rotation.y = -Math.PI / 2;

    const model = new THREE.Group();
    model.scale.setScalar(0.83);
    model.position.y = -0.25;
    seat.add(model);

    const hand = new THREE.Bone();
    hand.position.set(0.13, 0.71, 0.004);
    hand.rotation.set(0.1, -0.2, 0.3);
    model.add(hand);

    const seatPosition = [0.1, 0.76, 0.075] as const;
    const seatRotation = [-0.14, -0.22, 0.08] as const;
    const anchor = getHandCardAnchor(seat, hand, seatPosition, seatRotation);
    const cards = new THREE.Group();
    cards.position.fromArray(anchor.position);
    cards.quaternion.fromArray(anchor.quaternion);
    cards.scale.fromArray(anchor.scale);
    hand.add(cards);
    seat.updateMatrixWorld(true);

    const expectedPosition = seat.localToWorld(new THREE.Vector3(...seatPosition));
    const expectedRotation = seat.getWorldQuaternion(new THREE.Quaternion())
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...seatRotation)));
    expectClose(cards.getWorldPosition(new THREE.Vector3()), expectedPosition);
    expect(cards.getWorldQuaternion(new THREE.Quaternion()).angleTo(expectedRotation)).toBeLessThan(1e-6);

    hand.rotation.z += 0.5;
    seat.updateMatrixWorld(true);
    expect(cards.getWorldPosition(new THREE.Vector3()).distanceTo(expectedPosition)).toBeGreaterThan(0.01);

    // A seat reassignment changes the Sitting phase. Re-anchor after that new pose.
    const nextPhaseAnchor = getHandCardAnchor(seat, hand, seatPosition, seatRotation);
    cards.position.fromArray(nextPhaseAnchor.position);
    cards.quaternion.fromArray(nextPhaseAnchor.quaternion);
    cards.scale.fromArray(nextPhaseAnchor.scale);
    seat.updateMatrixWorld(true);
    expectClose(cards.getWorldPosition(new THREE.Vector3()), expectedPosition);
  });
});
