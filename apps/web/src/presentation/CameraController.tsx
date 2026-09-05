"use client";

import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { socketClient } from "../network/socket-client";
import { useGameStore } from "../store/game-store";
import { presentationBus, TrucoCallLevel } from "./presentation-bus";

export type CameraDirectorState =
  | "DEFAULT"
  | "DEALING"
  | "LOCAL_TURN"
  | "OPPONENT_TURN"
  | "CALL_FOCUS"
  | "TRUCO"
  | "RETRUCO"
  | "VALE_CUATRO"
  | "ROUND_RESULT"
  | "MATCH_RESULT"
  | "PUNISHMENT";

// Seated Eye-Level 3x3 Matrix Grid LookAt Targets [X, Y, Z]
// South player seated posture: eye-level Y = 0.42, Z = 3.10.
const SEATED_LOOK_TARGETS: Record<string, [number, number, number]> = {
  // Top Row: Look across at North Player's face/eyes
  "0,0": [-1.4, 0.40, -3.2],
  "0,1": [0.0, 0.42, -3.4],   // Direct eye contact across table
  "0,2": [1.4, 0.40, -3.2],

  // Mid Row: Balanced table center & flank rivals
  "1,0": [-3.5, 0.05, 0.0],   // Looking directly at West rival
  "1,1": [0.0, -0.05, -0.8],  // Default seated view: ~60% table felt, cards in bottom 25%, opponent face/chest framed in top half
  "1,2": [3.2, 0.05, 0.3],    // Looking at East rival and table score notebook

  // Bottom Row: Looking down at own cards in hand
  "2,0": [-0.5, -0.22, 2.3],
  "2,1": [0.0, -0.25, 2.3],   // Downward gaze right at own fanned cards in hand
  "2,2": [0.5, -0.22, 2.3]
};

// Seated Camera Base Positions per 3x3 matrix
const SEATED_CAM_POSITIONS: Record<string, [number, number, number]> = {
  "0,0": [-0.10, 0.44, 3.10],
  "0,1": [0.0, 0.44, 3.10],   // Sitting tall, eye-to-eye
  "0,2": [0.10, 0.44, 3.10],

  "1,0": [-0.15, 0.42, 3.08],
  "1,1": [0.0, 0.42, 3.10],   // Default comfortable seated posture
  "1,2": [0.15, 0.42, 3.08],

  "2,0": [-0.06, 0.38, 3.05],
  "2,1": [0.0, 0.38, 3.05],   // Slight natural head dip to inspect hand
  "2,2": [0.06, 0.38, 3.05]
};

export const CameraController: React.FC = () => {
  const { camera } = useThree();
  const currentLook = useGameStore((s) => s.currentLook);
  const setCurrentLook = useGameStore((s) => s.setCurrentLook);
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const directorStateRef = useRef<CameraDirectorState>("DEFAULT");
  const stateTimerRef = useRef<number>(0);
  const callerSeatRef = useRef<number>(2); // Default North

  const currentLookAt = useRef(new THREE.Vector3(0, -0.05, -0.8));
  const currentCamPos = useRef(new THREE.Vector3(0, 0.42, 3.10));
  const targetFov = useRef<number>(48);
  const lastEmittedLook = useRef<string>("1,1");
  const throttleTimer = useRef<number>(0);

  // 1. Keyboard Controls (Numpad 1-9, Arrows, Space)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      let newRow: number | null = null;
      let newCol: number | null = null;

      switch (e.code) {
        case "Numpad8":
        case "Digit8":
          newRow = 0; newCol = 1; break;
        case "Numpad4":
        case "Digit4":
          newRow = 1; newCol = 0; break;
        case "Numpad5":
        case "Digit5":
        case "Space":
          newRow = 1; newCol = 1; break;
        case "Numpad6":
        case "Digit6":
          newRow = 1; newCol = 2; break;
        case "Numpad2":
        case "Digit2":
          newRow = 2; newCol = 1; break;
        case "ArrowUp":
          newRow = 0; newCol = 1; break;
        case "ArrowDown":
          newRow = 2; newCol = 1; break;
        case "ArrowLeft":
          newRow = 1; newCol = 0; break;
        case "ArrowRight":
          newRow = 1; newCol = 2; break;
      }

      if (newRow !== null && newCol !== null) {
        const isCorner = (newRow === 0 || newRow === 2) && (newCol === 0 || newCol === 2);
        if (!isCorner) {
          setCurrentLook({ row: newRow, col: newCol });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setCurrentLook]);

  // 2. Mouse Edge Tracking (Cardinal only with generous central deadzone)
  useEffect(() => {
    let edgeTimer: NodeJS.Timeout | null = null;
    let pendingEdgeKey: string | null = null;

    const EDGE_THRESHOLD = 0.035; // Must reach within 3.5% of the screen border to trigger
    const CORNER_MARGIN = 0.12;   // Exclude corners to ensure clean cardinal focus

    const handleMouseMove = (e: MouseEvent) => {
      // Never trigger camera turn while clicking or dragging (e.g. playing cards)
      if (e.buttons !== 0) {
        if (edgeTimer) {
          clearTimeout(edgeTimer);
          edgeTimer = null;
          pendingEdgeKey = null;
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && target.closest("button, input, textarea, [role='dialog'], [role='menu'], [role='tab']")) {
        return;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w <= 0 || h <= 0) return;

      const xRatio = e.clientX / w;
      const yRatio = e.clientY / h;

      // Check cardinal edge zones ("casi a la punta")
      const isTopEdge = yRatio < EDGE_THRESHOLD && xRatio >= CORNER_MARGIN && xRatio <= 1 - CORNER_MARGIN;
      const isBottomEdge = yRatio > 1 - EDGE_THRESHOLD && xRatio >= CORNER_MARGIN && xRatio <= 1 - CORNER_MARGIN;
      const isLeftEdge = xRatio < EDGE_THRESHOLD && yRatio >= CORNER_MARGIN && yRatio <= 1 - CORNER_MARGIN;
      const isRightEdge = xRatio > 1 - EDGE_THRESHOLD && yRatio >= CORNER_MARGIN && yRatio <= 1 - CORNER_MARGIN;

      let targetRow = 1;
      let targetCol = 1;
      let isAtEdge = false;

      if (isTopEdge) {
        targetRow = 0; targetCol = 1; isAtEdge = true;
      } else if (isBottomEdge) {
        targetRow = 2; targetCol = 1; isAtEdge = true;
      } else if (isLeftEdge) {
        targetRow = 1; targetCol = 0; isAtEdge = true;
      } else if (isRightEdge) {
        targetRow = 1; targetCol = 2; isAtEdge = true;
      }

      if (isAtEdge) {
        const edgeKey = `${targetRow},${targetCol}`;
        // If already looking at this target, nothing to do
        if (currentLook.row === targetRow && currentLook.col === targetCol) {
          return;
        }

        // Dwell check: cursor must rest at the edge for 70ms before camera pivots
        if (pendingEdgeKey !== edgeKey) {
          pendingEdgeKey = edgeKey;
          if (edgeTimer) clearTimeout(edgeTimer);
          edgeTimer = setTimeout(() => {
            setCurrentLook({ row: targetRow, col: targetCol });
            edgeTimer = null;
            pendingEdgeKey = null;
          }, 70);
        }
      } else {
        // Cursor is in the massive central area (deadzone: ~93% of the viewport)
        if (edgeTimer) {
          clearTimeout(edgeTimer);
          edgeTimer = null;
        }
        pendingEdgeKey = null;

        // If previously tilted towards an edge, return smoothly to center seated view
        if (currentLook.row !== 1 || currentLook.col !== 1) {
          setCurrentLook({ row: 1, col: 1 });
        }
      }
    };

    const handleMouseLeave = () => {
      if (edgeTimer) {
        clearTimeout(edgeTimer);
        edgeTimer = null;
      }
      pendingEdgeKey = null;
      if (currentLook.row !== 1 || currentLook.col !== 1) {
        setCurrentLook({ row: 1, col: 1 });
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (edgeTimer) clearTimeout(edgeTimer);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [currentLook, setCurrentLook]);

  // 3. Socket Look Broadcast
  useEffect(() => {
    const key = `${currentLook.row},${currentLook.col}`;
    if (key !== lastEmittedLook.current) {
      const now = performance.now();
      if (now - throttleTimer.current > 80) {
        lastEmittedLook.current = key;
        throttleTimer.current = now;
        socketClient.sendLook(currentLook.row, currentLook.col);
      }
    }
  }, [currentLook]);

  // 4. Presentation Bus Event Listeners (Cinematic State Transitions)
  useEffect(() => {
    const unsubDealt = presentationBus.on("CARD_DEALT", () => {
      directorStateRef.current = "DEALING";
      stateTimerRef.current = performance.now() + 1200;
    });

    const unsubTruco = presentationBus.on("TRUCO_CALLED", (data) => {
      if (data.level === "vale_cuatro") {
        directorStateRef.current = "VALE_CUATRO";
        stateTimerRef.current = performance.now() + 1600;
      } else if (data.level === "retruco") {
        directorStateRef.current = "RETRUCO";
        stateTimerRef.current = performance.now() + 1300;
      } else {
        directorStateRef.current = "TRUCO";
        stateTimerRef.current = performance.now() + 1100;
      }

      // Identify seat of caller for focus
      const caller = gameState?.players.find((p) => p.id === data.callerPlayerId);
      if (caller) {
        callerSeatRef.current = caller.seat;
      }
    });

    const unsubTurn = presentationBus.on("TURN_CHANGED", (data) => {
      const activeState = directorStateRef.current;
      if (
        activeState !== "TRUCO" &&
        activeState !== "RETRUCO" &&
        activeState !== "VALE_CUATRO" &&
        activeState !== "ROUND_RESULT" &&
        activeState !== "MATCH_RESULT"
      ) {
        if (data.isLocalTurn) {
          directorStateRef.current = "LOCAL_TURN";
        } else {
          directorStateRef.current = "OPPONENT_TURN";
        }
      }
    });

    const unsubRound = presentationBus.on("ROUND_OUTCOME", () => {
      directorStateRef.current = "ROUND_RESULT";
      stateTimerRef.current = performance.now() + 2400;
    });

    const unsubMatch = presentationBus.on("MATCH_OUTCOME", () => {
      directorStateRef.current = "MATCH_RESULT";
      stateTimerRef.current = performance.now() + 6000;
    });

    const unsubPunish = presentationBus.on("PUNISHMENT_TRIGGERED", () => {
      directorStateRef.current = "PUNISHMENT";
    });

    return () => {
      unsubDealt();
      unsubTruco();
      unsubTurn();
      unsubRound();
      unsubMatch();
      unsubPunish();
    };
  }, [gameState]);

  // 5. Per-Frame Camera Lerp (Smooth, Seated, Ergonomic)
  useFrame((_, delta) => {
    const now = performance.now();

    // Check transient director state expiration
    if (stateTimerRef.current > 0 && now > stateTimerRef.current) {
      stateTimerRef.current = 0;
      const isMyTurn = gameState?.currentTurnPlayerId === playerId;
      directorStateRef.current = isMyTurn ? "LOCAL_TURN" : "DEFAULT";
    }

    const key = `${currentLook.row},${currentLook.col}`;
    const baseLook = SEATED_LOOK_TARGETS[key] || SEATED_LOOK_TARGETS["1,1"];
    const baseCam = SEATED_CAM_POSITIONS[key] || SEATED_CAM_POSITIONS["1,1"];

    const targetPos = new THREE.Vector3(baseCam[0], baseCam[1], baseCam[2]);
    const targetLook = new THREE.Vector3(baseLook[0], baseLook[1], baseLook[2]);
    let targetCameraFov = 48;

    // Apply Cinematic Director State Modulations
    const state = directorStateRef.current;
    switch (state) {
      case "DEALING": {
        // Subtle pull-back to observe cards being distributed
        targetPos.y += 0.08;
        targetPos.z += 0.16;
        targetLook.y -= 0.04;
        break;
      }

      case "LOCAL_TURN": {
        // 0.3s gentle tilt down toward own cards in foreground
        targetPos.y -= 0.03;
        targetPos.z -= 0.05;
        targetLook.y -= 0.06;
        break;
      }

      case "OPPONENT_TURN": {
        // Subtle bias towards table center
        targetLook.y += 0.02;
        break;
      }

      case "TRUCO":
      case "RETRUCO": {
        // 0.4 - 0.7s dolly push toward caller
        targetPos.z -= 0.35;
        targetPos.y -= 0.02;
        targetLook.y += 0.08;
        break;
      }

      case "VALE_CUATRO": {
        // 0.6 - 0.9s dramatic push & FOV tighten (Interrogation atmosphere)
        targetPos.z -= 0.55;
        targetPos.y -= 0.04;
        targetLook.y += 0.14;
        targetCameraFov = 42;
        // Adrenaline camera micro-shake
        const shake = (Math.random() - 0.5) * 0.035;
        targetPos.x += shake;
        targetPos.y += shake * 0.5;
        break;
      }

      case "ROUND_RESULT": {
        // Subtle slow celebratory drift
        const t = now * 0.001;
        targetPos.x += Math.sin(t * 0.8) * 0.08;
        targetLook.y += 0.05;
        break;
      }

      case "MATCH_RESULT": {
        // Pull back slightly to frame full table victory
        targetPos.set(0, 0.75, 3.45);
        targetLook.set(0, 0.05, -1.0);
        targetCameraFov = 50;
        break;
      }

      case "PUNISHMENT": {
        // Tight focus on the Russian Roulette revolver
        targetPos.set(0, 0.20, 1.85);
        targetLook.set(0, -0.32, 0.4);
        targetCameraFov = 46;
        break;
      }

      default:
        break;
    }

    // Smooth Lerp transitions (cinematic 5.5 rate)
    const lerpRate = Math.min(1, delta * 5.5);
    currentCamPos.current.lerp(targetPos, lerpRate);
    currentLookAt.current.lerp(targetLook, lerpRate);

    // Dynamic FOV update
    if ((camera as THREE.PerspectiveCamera).fov !== targetCameraFov) {
      targetFov.current = THREE.MathUtils.lerp(targetFov.current, targetCameraFov, lerpRate);
      (camera as THREE.PerspectiveCamera).fov = targetFov.current;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(currentCamPos.current);
    camera.lookAt(currentLookAt.current);
  });

  return null;
};
