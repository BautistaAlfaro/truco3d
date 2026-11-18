"use client";

import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { socketClient } from "../network/socket-client";
import { useGameStore } from "../store/game-store";
import { presentationBus } from "./presentation-bus";
import {
  CARD_PLAY_FOCUS_DURATION_MS,
  cardPlayFocusStrength,
  nextCardPlayFocus,
  type CardPlayFocus
} from "./card-play-camera-focus";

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

export interface PovPreset {
  id: 1 | 2 | 3;
  name: string;
  shortName: string;
  description: string;
  baseCam: [number, number, number];
  baseLook: [number, number, number];
  fov: number;
}

export const POV_PRESETS: Record<number, PovPreset> = {
  1: {
    id: 1,
    name: "Ojo de Jugador",
    shortName: "Jugador",
    description: "Primera persona sentada frente a la mesa con cartas abajo y paño despejado.",
    baseCam: [0, 0.50, 0.98],
    baseLook: [0, -0.02, -0.44],
    fov: 52
  },
  2: {
    id: 2,
    name: "Cinematográfica",
    shortName: "Cinemática",
    description: "Plano amplio de la pulpería enmarcando todos los asientos y la barra.",
    baseCam: [0, 0.72, 1.38],
    baseLook: [0, 0.06, -0.60],
    fov: 58
  },
  3: {
    id: 3,
    name: "Táctica Cenital",
    shortName: "Mesa",
    description: "Vista táctica elevada sobre el paño, bazas y mano sin recortar cabezas.",
    baseCam: [0, 1.12, 0.88],
    baseLook: [0, 0.02, -0.22],
    fov: 54
  }
};

export const CameraController: React.FC = () => {
  const { camera, size } = useThree();
  const currentLook = useGameStore((s) => s.currentLook);
  const setCurrentLook = useGameStore((s) => s.setCurrentLook);
  const activePov = useGameStore((s) => s.activePov);
  const currentScreen = useGameStore((s) => s.currentScreen);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const directorStateRef = useRef<CameraDirectorState>("DEFAULT");
  const stateTimerRef = useRef<number>(0);
  const callerSeatRef = useRef<number>(2);
  const prevPovRef = useRef<number>(activePov);
  const povSwitchedRef = useRef<boolean>(false);
  const cardFocusRef = useRef<CardPlayFocus | null>(null);

  const currentLookAt = useRef(new THREE.Vector3(0, -0.02, -0.44));
  const currentCamPos = useRef(new THREE.Vector3(0, 0.50, 0.98));
  const targetPosRef = useRef(new THREE.Vector3());
  const targetLookRef = useRef(new THREE.Vector3());
  const targetFov = useRef<number>(52);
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

    const EDGE_THRESHOLD = 0.035;
    const CORNER_MARGIN = 0.12;

    const handleMouseMove = (e: MouseEvent) => {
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
        if (currentLook.row === targetRow && currentLook.col === targetCol) {
          return;
        }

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
        if (edgeTimer) {
          clearTimeout(edgeTimer);
          edgeTimer = null;
        }
        pendingEdgeKey = null;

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
        directorStateRef.current = data.isLocalTurn ? "LOCAL_TURN" : "OPPONENT_TURN";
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

  useEffect(() => {
    return presentationBus.on("CARD_PLAYED", (data) => {
      const { gameState: latestGame, playerId: localId, activePov: pov, accessibilitySettings } = useGameStore.getState();
      cardFocusRef.current = nextCardPlayFocus(
        latestGame?.players ?? [],
        localId,
        data.playerId,
        data.isLocalPlayer,
        pov,
        accessibilitySettings.reduceEffects,
        performance.now()
      );
    });
  }, []);

  useEffect(() => {
    if (prevPovRef.current !== activePov) {
      prevPovRef.current = activePov;
      povSwitchedRef.current = true;
      cardFocusRef.current = null;
      setCurrentScreen("GAME_TABLE");
    }
  }, [activePov, setCurrentScreen]);

  // 5. Per-Frame Camera Lerp (Zero allocations inside useFrame)
  useFrame((_, delta) => {
    const now = performance.now();

    if (prevPovRef.current !== activePov) {
      prevPovRef.current = activePov;
      povSwitchedRef.current = true;
      cardFocusRef.current = null;
    }

    if (stateTimerRef.current > 0 && now > stateTimerRef.current) {
      stateTimerRef.current = 0;
      const isMyTurn = gameState?.currentTurnPlayerId === playerId;
      directorStateRef.current = isMyTurn ? "LOCAL_TURN" : "DEFAULT";
    }

    const activePreset = POV_PRESETS[activePov] || POV_PRESETS[1];
    const targetPos = targetPosRef.current;
    const targetLook = targetLookRef.current;
    let targetCameraFov = activePreset.fov;

    const isAtTable = Boolean(gameState && gameState.phase !== "LOBBY");
    const routeToTablePreset =
      isAtTable || currentScreen === "GAME_TABLE" || povSwitchedRef.current;

    if (!routeToTablePreset && currentScreen === "LANDING") {
      // Framing across the card table toward the pulpería bar counter
      targetPos.set(-1.35, 0.62, 1.85);
      targetLook.set(0.15, 0.10, -2.20);
      targetCameraFov = 56;
    } else if (!routeToTablePreset && currentScreen === "MENU") {
      // Elevated corner overview of table, chairs & bar
      targetPos.set(1.85, 1.15, 2.05);
      targetLook.set(-0.10, 0.0, -1.20);
      targetCameraFov = 54;
    } else {
      targetPos.set(...activePreset.baseCam);
      targetLook.set(...activePreset.baseLook);
      targetCameraFov = activePreset.fov;

      const { row, col } = currentLook;
      if (row === 0) {
        // Looking Up / North rival face
        targetLook.y += 0.22;
        targetLook.z -= 0.12;
        targetPos.y += 0.02;
        if (col === 0) { targetLook.x -= 0.35; targetPos.x -= 0.03; }
        if (col === 2) { targetLook.x += 0.35; targetPos.x += 0.03; }
      } else if (row === 2) {
        // Looking Down / Cards in hand
        targetLook.y -= 0.18;
        targetLook.z += 0.30;
        targetPos.y -= 0.02;
        targetPos.z -= 0.02;
        if (col === 0) { targetLook.x -= 0.18; }
        if (col === 2) { targetLook.x += 0.18; }
      } else {
        if (col === 0) {
          // Looking West (Rival Left)
          targetLook.x -= 0.68;
          targetLook.z += 0.25;
          targetPos.x -= 0.04;
        } else if (col === 2) {
          // Looking East (Rival Right & Notebook)
          targetLook.x += 0.68;
          targetLook.z += 0.25;
          targetPos.x += 0.04;
        }
      }
    }

    const state = directorStateRef.current;
    switch (state) {
      case "DEALING": {
        targetPos.y += 0.04;
        targetPos.z += 0.08;
        targetLook.y -= 0.02;
        break;
      }
      case "LOCAL_TURN": {
        targetLook.y -= 0.015;
        break;
      }
      case "OPPONENT_TURN": {
        targetLook.y += 0.01;
        break;
      }
      case "TRUCO":
      case "RETRUCO": {
        targetPos.z -= 0.14;
        targetPos.y -= 0.01;
        targetLook.y += 0.04;
        break;
      }
      case "VALE_CUATRO": {
        targetPos.z -= reduceEffects ? 0.08 : 0.22;
        targetPos.y -= reduceEffects ? 0.0 : 0.02;
        targetLook.y += 0.06;
        targetCameraFov = Math.max(40, activePreset.fov - (reduceEffects ? 2 : 7));
        if (!reduceEffects) {
          const shake = (Math.random() - 0.5) * 0.012;
          targetPos.x += shake;
          targetPos.y += shake * 0.5;
        }
        break;
      }
      case "ROUND_RESULT": {
        if (!reduceEffects) {
          const t = now * 0.001;
          targetPos.x += Math.sin(t * 0.8) * 0.035;
        }
        targetLook.y += 0.02;
        break;
      }
      case "MATCH_RESULT": {
        targetPos.y += 0.14;
        targetPos.z += 0.30;
        targetLook.y += 0.04;
        targetCameraFov = activePreset.fov + 3;
        break;
      }
      case "PUNISHMENT": {
        targetPos.set(0, 0.28, 0.88);
        targetLook.set(0, 0.01, 0.15);
        targetCameraFov = 46;
        break;
      }
      default:
        break;
    }

    const cardFocus = cardFocusRef.current;
    if (cardFocus) {
      const elapsed = now - cardFocus.startedAt;
      if (activePov === 3 || reduceEffects || elapsed >= CARD_PLAY_FOCUS_DURATION_MS) {
        cardFocusRef.current = null;
      } else if (state === "DEFAULT" || state === "LOCAL_TURN" || state === "OPPONENT_TURN") {
        const strength = cardPlayFocusStrength(elapsed);
        targetLook.x += (cardFocus.target.x - targetLook.x) * strength;
        targetLook.y += (cardFocus.target.y - targetLook.y) * strength;
        targetLook.z += (cardFocus.target.z - targetLook.z) * strength;
      }
    }

    // Adapt FOV smoothly on narrow mobile portrait viewports so cards and table stay framed
    const aspect = size.height > 0 ? size.width / size.height : 16 / 9;
    if (aspect < 0.85) {
      targetCameraFov = Math.min(64, targetCameraFov + (0.85 - aspect) * 14);
    }

    const lerpRate = Math.min(1, delta * 5.5);
    currentCamPos.current.lerp(targetPos, lerpRate);
    currentLookAt.current.lerp(targetLook, lerpRate);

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
