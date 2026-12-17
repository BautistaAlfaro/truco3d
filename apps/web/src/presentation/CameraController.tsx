"use client";
import { cameraPolicy, firstPersonLookHeight, ordinaryObserverPose, seatedLookAlpha } from "./camera-policy";
import { spectatorSeatPose } from "./spectator-seat-pose";

import { shouldIgnoreGameShortcut } from "../lib/game-shortcuts";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { socketClient } from "../network/socket-client";
import { useGameStore } from "../store/game-store";
import { presentationBus } from "./presentation-bus";
import { audioManager } from "./AudioManager";
import { getTrucoRank } from "@liars-truco/shared";

// Pre-allocated scratch vectors for zero-allocation useFrame camera & HRTF evaluation
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _listenerFwd = new THREE.Vector3();
const _listenerUp = new THREE.Vector3();

const CAMERA_POS_LAMBDA = 6.0;
const CAMERA_LOOK_LAMBDA = 7.5;
const CAMERA_FOV_LAMBDA = 6.0;
const FOV_SETTLE_EPSILON = 0.01;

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
    description: "Primera persona frente a la mesa; laterales fuera del encuadre base.",
    baseCam: [0, 0.50, 1.00],
    baseLook: [0, 0.08, -0.44],
    fov: 48
  },
  2: {
    id: 2,
    name: "Cinematográfica",
    shortName: "Cinemática",
    description: "Plano medio de la pulpería y la mesa central.",
    baseCam: [0, 0.72, 1.38],
    baseLook: [0, 0.06, -0.60],
    fov: 52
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
  const lobbyCameraFocus = useGameStore((s) => s.lobbyCameraFocus);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const spectatorSession = useGameStore(state => state.spectatorSession);
  const invitedSeat = useGameStore(state => state.spectatorSession?.seat);
  const fixedSpectatorPose = useMemo(() => invitedSeat ? spectatorSeatPose(invitedSeat, gameState?.config.mode ?? "2V2") : null, [invitedSeat, gameState?.config.mode]);
  const isSeatedPlayer = useMemo(
    () => Boolean(gameState?.players.some((player) => player.id === playerId)),
    [gameState?.players, playerId]
  );
  const resolvedPolicy = useMemo(
    () => cameraPolicy(isSeatedPlayer, Boolean(spectatorSession), Boolean(invitedSeat), activePov),
    [isSeatedPlayer, spectatorSession, invitedSeat, activePov]
  );
  const publicObserverPose = useMemo(
    () => ordinaryObserverPose(isSeatedPlayer, Boolean(spectatorSession), Boolean(invitedSeat)),
    [isSeatedPlayer, spectatorSession, invitedSeat]
  );
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const directorStateRef = useRef<CameraDirectorState>("DEFAULT");
  const stateTimerRef = useRef<number>(0);
  const callerSeatRef = useRef<number>(2);
  const prevPovRef = useRef<number>(activePov);
  const povSwitchedRef = useRef<boolean>(false);

  const [currentLookAt] = useState(() => new THREE.Vector3(0, 0.08, -0.44));
  const [currentCamPos] = useState(() => new THREE.Vector3(0, 0.50, 0.98));
  const targetFov = useRef<number>(52);
  const lastEmittedLook = useRef<string>("1,1");
  const throttleTimer = useRef<number>(0);
  const slamShakeTimerRef = useRef<number>(0);
  const freeGazeRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const previousSeatedRoom = useRef<string | null>(null);

  // 1. Keyboard Controls (Numpad 1-9, Arrows, Space)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
      const store = useGameStore.getState();
      if (store.freeRoamMode && !store.gameState && !store.spectatorSession) return;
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
        case "KeyA":
          newRow = 1; newCol = 0; break;
        case "ArrowRight":
        case "KeyD":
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
      if ((e as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }).sourceCapabilities?.firesTouchEvents) return;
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

      // Continuous clamped free look (LT-213: ±45° H = ±0.785 rad, ±25° V = ±0.436 rad)
      const centeredX = (xRatio - 0.5) * 2;
      const centeredY = (yRatio - 0.5) * 2;
      const deadX = Math.abs(centeredX) < 0.22 ? 0 : (centeredX - Math.sign(centeredX) * 0.22) / 0.78;
      const deadY = Math.abs(centeredY) < 0.22 ? 0 : (centeredY - Math.sign(centeredY) * 0.22) / 0.78;
      freeGazeRef.current.yaw = THREE.MathUtils.clamp(deadX * 0.785, -0.785, 0.785);
      freeGazeRef.current.pitch = THREE.MathUtils.clamp(-deadY * 0.436, -0.436, 0.436);

      const nowMs = performance.now();
      if (nowMs - throttleTimer.current > 110 && useGameStore.getState().gameState) {
        throttleTimer.current = nowMs;
        useGameStore.getState().setFreeGaze({
          yaw: freeGazeRef.current.yaw,
          pitch: freeGazeRef.current.pitch
        });
        socketClient.sendLook(
          currentLook.row,
          currentLook.col,
          Number(freeGazeRef.current.yaw.toFixed(3)),
          Number(freeGazeRef.current.pitch.toFixed(3))
        );
      }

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
    const unsubCard = presentationBus.on("CARD_PLAYED", (data) => {
      if (data.card && getTrucoRank(data.card) >= 11) {
        slamShakeTimerRef.current = 0.15;
      }
    });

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
      unsubCard();
      unsubDealt();
      unsubTruco();
      unsubTurn();
      unsubRound();
      unsubMatch();
      unsubPunish();
    };
  }, [gameState]);

  useEffect(() => {
    if (prevPovRef.current !== activePov) {
      prevPovRef.current = activePov;
      povSwitchedRef.current = true;
      setCurrentScreen("GAME_TABLE");
    }
  }, [activePov, setCurrentScreen]);

  // 5. Per-Frame Camera Damping (Zero allocations, frame-rate independent)
  useFrame((_, delta) => {
    if (!gameState || spectatorSession || resolvedPolicy.pov !== 1) previousSeatedRoom.current = null;
    if (useGameStore.getState().freeRoamMode && !gameState && !spectatorSession) {
      return;
    }
    if (fixedSpectatorPose) {
      camera.position.set(...fixedSpectatorPose.position);
      camera.lookAt(...fixedSpectatorPose.lookAt);
      const perspective=camera as THREE.PerspectiveCamera;
      if(perspective.fov!==fixedSpectatorPose.fov){perspective.fov=fixedSpectatorPose.fov;perspective.updateProjectionMatrix();}
      return;
    }
    if (gameState && publicObserverPose) {
      camera.position.set(...publicObserverPose.position);
      camera.lookAt(...publicObserverPose.lookAt);
      const perspective = camera as THREE.PerspectiveCamera;
      if (perspective.fov !== publicObserverPose.fov) { perspective.fov = publicObserverPose.fov; perspective.updateProjectionMatrix(); }
      return;
    }
    if (gameState && (resolvedPolicy.fixed || resolvedPolicy.pov === 1)) {
      // The seat never translates or follows calls. Only intentional head turns change gaze.
      camera.position.set(0, 0.50, 1.00);
      const col = resolvedPolicy.fixed ? 1 : currentLook.col;
      const row = resolvedPolicy.fixed ? 1 : currentLook.row;
      const baseLookX = col === 0 ? -1.11 : col === 2 ? 1.11 : 0;
      const baseLookY = firstPersonLookHeight(row, col, resolvedPolicy.fixed, size.height > 0 ? size.width / size.height : 16 / 9);
      const baseLookZ = col === 1 ? -0.44 : 0;

      if (!resolvedPolicy.fixed && col === 1 && row === 1) {
        // Layer continuous mouse look (±45° H, ±25° V) onto POV 1 without breaking card view
        const radius = 1.44;
        const gYaw = freeGazeRef.current.yaw;
        const gPitch = freeGazeRef.current.pitch;
        _targetLook.set(
          Math.sin(gYaw) * radius,
          baseLookY + Math.sin(gPitch) * 0.9,
          1.00 - Math.cos(gYaw) * radius
        );
      } else {
        _targetLook.set(baseLookX, baseLookY, baseLookZ);
      }

      if (slamShakeTimerRef.current > 0) {
        slamShakeTimerRef.current = Math.max(0, slamShakeTimerRef.current - Math.min(delta, 0.05));
        if (!reduceEffects) {
          const shakeAmp = (slamShakeTimerRef.current / 0.15) * 0.015;
          _targetLook.x += Math.sin(performance.now() * 0.085) * shakeAmp;
          _targetLook.y += Math.cos(performance.now() * 0.11) * shakeAmp;
        }
      }

      if (reduceEffects || resolvedPolicy.fixed) currentLookAt.copy(_targetLook);
      else currentLookAt.lerp(_targetLook, seatedLookAlpha(previousSeatedRoom.current, gameState.roomId, delta));
      if (!spectatorSession) previousSeatedRoom.current = gameState.roomId;
      camera.lookAt(currentLookAt);
      const perspective = camera as THREE.PerspectiveCamera;
      if (perspective.fov !== 48) { perspective.fov = 48; perspective.updateProjectionMatrix(); }

      camera.getWorldDirection(_listenerFwd);
      _listenerUp.copy(camera.up).applyQuaternion(camera.quaternion);
      audioManager.syncListenerOrientation(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        _listenerFwd.x,
        _listenerFwd.y,
        _listenerFwd.z,
        _listenerUp.x,
        _listenerUp.y,
        _listenerUp.z
      );
      return;
    }
    const dt = Math.min(delta, 0.05);
    const now = performance.now();

    if (prevPovRef.current !== activePov) {
      prevPovRef.current = activePov;
      povSwitchedRef.current = true;
    }

    if (stateTimerRef.current > 0 && now > stateTimerRef.current) {
      stateTimerRef.current = 0;
      const isMyTurn = gameState?.currentTurnPlayerId === playerId;
      directorStateRef.current = isMyTurn ? "LOCAL_TURN" : "DEFAULT";
    }

    const activePreset = POV_PRESETS[activePov] || POV_PRESETS[1];
    const targetPos = _targetPos;
    const targetLook = _targetLook;
    let targetCameraFov = activePreset.fov;

    const isAtTable = Boolean(gameState && gameState.phase !== "LOBBY");
    const routeToTablePreset =
      isAtTable || currentScreen === "GAME_TABLE" || povSwitchedRef.current;

    if (!routeToTablePreset && currentScreen === "LANDING") {
      if (lobbyCameraFocus === "CHAIR") {
        // Pan gently toward empty chair facing the fox (LT-115)
        targetPos.set(0.55, 0.56, 1.35);
        targetLook.set(-0.15, 0.12, -1.05);
        targetCameraFov = 50;
      } else if (lobbyCameraFocus === "TABLE_PROPS") {
        // Focus revolver & cards on the green baize (LT-115)
        targetPos.set(0.35, 0.44, 0.88);
        targetLook.set(0.18, 0.02, 0.35);
        targetCameraFov = 46;
      } else if (lobbyCameraFocus === "PARROQUIANO") {
        // Frame the background chair for inspecting Los Parroquianos (LT-116)
        targetPos.set(0.0, 0.50, 0.96);
        targetLook.set(0.0, 0.22, -1.21);
        targetCameraFov = 48;
      } else {
        // Framing across the card table toward the pulpería bar counter
        targetPos.set(-1.35, 0.62, 1.85);
        targetLook.set(0.15, 0.10, -2.20);
        targetCameraFov = 56;
      }
    } else if (!routeToTablePreset && currentScreen === "MENU") {
      // Elevated corner overview of table, chairs & bar
      targetPos.set(1.85, 1.15, 2.05);
      targetLook.set(-0.10, 0.0, -1.20);
      targetCameraFov = 54;
    } else {
      const baseCam = activePreset.baseCam;
      const baseLook = activePreset.baseLook;
      targetPos.set(baseCam[0], baseCam[1], baseCam[2]);
      targetLook.set(baseLook[0], baseLook[1], baseLook[2]);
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
          // Looking West (Rival Left — clear lateral glance for dynamic signals LT-094)
          targetLook.x -= 1.05;
          targetLook.z += 0.36;
          targetPos.x -= 0.06;
        } else if (col === 2) {
          // Looking East (Rival Right & Notebook — clear lateral glance LT-094)
          targetLook.x += 1.05;
          targetLook.z += 0.36;
          targetPos.x += 0.06;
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
          const t = now * 0.001;
          targetPos.x += Math.sin(t * 42) * 0.006;
          targetPos.y += Math.cos(t * 37) * 0.003;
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

    // Adapt FOV smoothly on narrow mobile portrait viewports so cards and table stay framed
    const aspect = size.height > 0 ? size.width / size.height : 16 / 9;
    if (aspect < 0.85) {
      targetCameraFov = Math.min(64, targetCameraFov + (0.85 - aspect) * 14);
    }

    const posAlpha = 1 - Math.exp(-CAMERA_POS_LAMBDA * dt);
    const lookAlpha = 1 - Math.exp(-CAMERA_LOOK_LAMBDA * dt);
    const fovAlpha = 1 - Math.exp(-CAMERA_FOV_LAMBDA * dt);

    currentCamPos.lerp(targetPos, posAlpha);
    currentLookAt.lerp(targetLook, lookAlpha);

    const perspectiveCam = camera as THREE.PerspectiveCamera;
    if (Math.abs(perspectiveCam.fov - targetCameraFov) > FOV_SETTLE_EPSILON) {
      targetFov.current = THREE.MathUtils.lerp(targetFov.current, targetCameraFov, fovAlpha);
      if (Math.abs(targetFov.current - targetCameraFov) <= FOV_SETTLE_EPSILON) {
        targetFov.current = targetCameraFov;
      }
      perspectiveCam.fov = targetFov.current;
      perspectiveCam.updateProjectionMatrix();
    }

    camera.position.copy(currentCamPos);
    camera.lookAt(currentLookAt);
  });

  return null;
};
