import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  CharacterAnimationController,
  CharacterMotionState,
  createEmptyAdditivePose,
  dampAdditivePose,
  normalizeClipStartZero,
  OneShotSlotState,
  stepOneShotSlotEnvelopes
} from "./CharacterAnimationController";

const POSE_KEYS = [
  "headPitch",
  "headYaw",
  "chestPitch",
  "leftArmX",
  "leftForearmY",
  "leftHandPitch",
  "rightArmX",
  "rightArmZ",
  "rightForearmX",
  "rightHandPitch"
] as const;

describe("character animation transition continuity", () => {
  it("cross-blends smoothly without 1-frame teleports when interrupting THINKING_CHIN with TRUCO or fadeOutTransient", () => {
    const controller = new CharacterAnimationController();
    const rawPose = createEmptyAdditivePose();
    const dampedPose = createEmptyAdditivePose();

    let nowMs = 1000;
    controller.triggerState(CharacterMotionState.THINKING_CHIN, 1600, nowMs);

    // Step 16ms frames up to t = 650ms (peak of THINKING_CHIN)
    for (let step = 0; step < 40; step++) {
      nowMs += 16;
      const pt = nowMs / 1000;
      controller.populateEmbeddedAdditivePose(pt, rawPose, 3, nowMs);
      dampAdditivePose(dampedPose, rawPose, 1, 1 - Math.exp(-12 * 0.016));
    }

    const peakRightForearm = dampedPose.rightForearmX;
    expect(peakRightForearm).toBeGreaterThan(0.25);

    // Interrupt mid-gesture with CALL_TRUCO_CHALLENGE and check max single-frame step
    controller.triggerState(CharacterMotionState.CALL_TRUCO_CHALLENGE, 1550, nowMs);
    let maxFrameDelta = 0;

    for (let step = 0; step < 30; step++) {
      const prev = { ...dampedPose };
      nowMs += 16;
      const pt = nowMs / 1000;
      controller.populateEmbeddedAdditivePose(pt, rawPose, 3, nowMs);
      dampAdditivePose(dampedPose, rawPose, 1, 1 - Math.exp(-12 * 0.016));

      for (const k of POSE_KEYS) {
        maxFrameDelta = Math.max(maxFrameDelta, Math.abs(dampedPose[k] - prev[k]));
      }
    }
    expect(maxFrameDelta).toBeLessThan(0.045);

    // Now test fadeOutTransient (triggered when an embedded clip starts over an ongoing pose)
    nowMs += 16;
    controller.fadeOutTransient(280, nowMs);
    let maxFadeOutDelta = 0;
    for (let step = 0; step < 25; step++) {
      const prev = { ...dampedPose };
      nowMs += 16;
      const pt = nowMs / 1000;
      controller.populateEmbeddedAdditivePose(pt, rawPose, 3, nowMs);
      dampAdditivePose(dampedPose, rawPose, 1, 1 - Math.exp(-12 * 0.016));
      for (const k of POSE_KEYS) {
        maxFadeOutDelta = Math.max(maxFadeOutDelta, Math.abs(dampedPose[k] - prev[k]));
      }
    }
    expect(maxFadeOutDelta).toBeLessThan(0.035);
  });

  it("maintains normalized Sitting + OneShot mixer weights === 1.0 at all times (never popping to bind A-pose)", () => {
    const dt = 1 / 60;
    const duration = 1.4;
    const slots: OneShotSlotState[] = [
      {
        elapsed: 0,
        duration,
        fadeInSec: 0.28,
        fadeOutSec: 0.36,
        aborting: false,
        abortElapsed: 0,
        abortDuration: 0.28,
        abortStartWeight: 0,
        weight: 0,
        done: false
      }
    ];

    const stepResult = { idleWeight: 1, totalOneShotWeight: 0 };
    let prevWeight = 0;
    let maxStep = 0;
    let reachedPeak = false;

    for (let frame = 0; frame <= 100; frame++) {
      if (!slots[0].done) {
        slots[0].elapsed = Math.min(duration, frame * dt);
      }
      const { idleWeight, totalOneShotWeight } = stepOneShotSlotEnvelopes(slots, dt, stepResult);
      expect(idleWeight + totalOneShotWeight).toBeCloseTo(1.0, 6);
      expect(idleWeight).toBeGreaterThanOrEqual(0);
      expect(totalOneShotWeight).toBeGreaterThanOrEqual(0);
      expect(totalOneShotWeight).toBeLessThanOrEqual(1.000001);

      maxStep = Math.max(maxStep, Math.abs(totalOneShotWeight - prevWeight));
      prevWeight = totalOneShotWeight;
      if (totalOneShotWeight > 0.99) reachedPeak = true;
    }

    expect(reachedPeak).toBe(true);
    expect(slots[0].done).toBe(true);
    expect(slots[0].weight).toBe(0);
    // Peak theoretical 60fps step of a 0.28s C2 smootherstep ramp is 1.875 / (60 * 0.28) ~= 0.112
    expect(maxStep).toBeLessThan(0.12);

    // Interrupting slot mid-playback with a second slot also stays strictly normalized to 1.0
    const first: OneShotSlotState = {
      elapsed: 0.45,
      duration: 1.4,
      fadeInSec: 0.28,
      fadeOutSec: 0.36,
      aborting: true,
      abortElapsed: 0,
      abortDuration: 0.28,
      abortStartWeight: 0.9,
      weight: 0.9,
      done: false
    };
    const second: OneShotSlotState = {
      elapsed: 0,
      duration: 1.5,
      fadeInSec: 0.28,
      fadeOutSec: 0.36,
      aborting: false,
      abortElapsed: 0,
      abortDuration: 0.28,
      abortStartWeight: 0,
      weight: 0,
      done: false
    };
    const multiSlots = [first, second];

    for (let frame = 0; frame <= 105; frame++) {
      if (!second.done) second.elapsed = Math.min(second.duration, frame * dt);
      const { idleWeight, totalOneShotWeight } = stepOneShotSlotEnvelopes(multiSlots, dt, stepResult);
      const sumSlots = multiSlots.reduce((acc, s) => acc + s.weight, 0);
      expect(idleWeight + sumSlots).toBeCloseTo(1.0, 6);
      expect(totalOneShotWeight).toBeCloseTo(sumSlots, 6);
    }
  });

  it("never flashes to bind pose when looping Blender Frame-1 clips (t0 > 0) with postMixer restoration", () => {
    const bone = new THREE.Bone();
    bone.name = "upper_armL";
    // Bind A-pose identity vs seated pose ~60 deg away
    const bindQuat = new THREE.Quaternion(0, 0, 0, 1);
    bone.quaternion.copy(bindQuat);
    const root = new THREE.Group();
    root.add(bone);

    const qA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, -0.5, -0.3));
    const qB = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95, -0.52, -0.28));
    // Simulate Blender Frame-1 start at 0.041667s (24fps) looping cleanly back to Frame 1
    const rawClip = new THREE.AnimationClip("Sitting", -1, [
      new THREE.QuaternionKeyframeTrack(
        "upper_armL.quaternion",
        [1 / 24, 1.5, 3.0],
        [qA.x, qA.y, qA.z, qA.w, qB.x, qB.y, qB.z, qB.w, qA.x, qA.y, qA.z, qA.w]
      )
    ]);
    const clip = normalizeClipStartZero(rawClip);
    expect(clip.tracks[0].times[0]).toBe(0);

    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip, root);
    action.reset().setLoop(THREE.LoopRepeat, Infinity).setEffectiveWeight(1).play();
    mixer.update(0);

    const postMixer = bone.quaternion.clone();
    const additiveDelta = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0.04));

    let minAngleDeg = 999;
    let maxStepDeg = 0;
    const prevQ = postMixer.clone().multiply(additiveDelta);

    for (let f = 0; f < 400; f++) {
      bone.quaternion.copy(postMixer);
      mixer.update(1 / 60);
      postMixer.copy(bone.quaternion);
      bone.quaternion.multiply(additiveDelta);

      const angleToBind =
        2 * Math.acos(Math.min(1, Math.abs(bone.quaternion.dot(bindQuat)))) * (180 / Math.PI);
      const stepDeg =
        2 * Math.acos(Math.min(1, Math.abs(bone.quaternion.dot(prevQ)))) * (180 / Math.PI);
      minAngleDeg = Math.min(minAngleDeg, angleToBind);
      maxStepDeg = Math.max(maxStepDeg, stepDeg);
      prevQ.copy(bone.quaternion);
    }

    expect(minAngleDeg).toBeGreaterThan(50);
    expect(maxStepDeg).toBeLessThan(1.5);
  });
});
