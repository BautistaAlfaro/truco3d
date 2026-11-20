"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Card } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { classifyTouchCardSwipe } from "../../lib/touch-gameplay";
import { canReleaseCard, acceptsDragPointer, cardReleaseHints, CardReleaseHint, createDragMotion, resetDragMotion, updateDragMotion } from "./card-kinematics";
import { Card3D } from "./Card3D";
import { AudioManager } from "../../presentation/AudioManager";

interface LocalPlayerHandProps {
  cards: readonly Card[];
  canPlay: boolean;
  playableCardIds: readonly string[];
}

interface ActiveDrag {
  cardId: string;
  pointerId: number;
  touch: boolean;
  clientX: number;
  clientY: number;
  at: number;
  startX: number;
  startY: number;
  dragged: boolean;
}

export const LocalPlayerHand: React.FC<LocalPlayerHandProps> = ({
  cards,
  canPlay,
  playableCardIds
}) => {
  const { camera, raycaster, pointer, size } = useThree();
  const pendingActionId = useGameStore((s) => s.pendingActionId);
  const activePov = useGameStore((s) => s.activePov);
  const reduceEffects = useGameStore(state => state.accessibilitySettings.reduceEffects);
  const roomId = useGameStore(state => state.roomId);
  const roundNumber = useGameStore(state => state.gameState?.roundNumber ?? 0);
  const releaseKey = `${roomId}:${roundNumber}:`;
  const motionRef = useRef(createDragMotion());
  const suppressRaf = useRef<number | null>(null);
  const releaseWorld = useMemo(() => new THREE.Vector3(), []);

  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);

  const handGroupRef = useRef<THREE.Group>(null);
  const cardGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const dragRef = useRef<ActiveDrag | null>(null);
  const activeTouches = useRef(new Set<number>());
  const lastDragDidHitRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const audioManager = AudioManager.getInstance();

  const count = cards.length;
  const centerIndex = (count - 1) / 2;

  // Pre-allocated math objects (zero per-render or per-frame allocations)
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0), []);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  const localHit = useMemo(() => new THREE.Vector3(), []);
  const hitPointRef = useRef(hitPoint);
  const localHitRef = useRef(localHit);

  const clearSuppressNextClickSoon = useCallback(() => {
    if (typeof window !== "undefined") {
      if (suppressRaf.current !== null) window.cancelAnimationFrame(suppressRaf.current);
      suppressRaf.current = window.requestAnimationFrame(() => {
        suppressRaf.current = null;
        suppressNextClickRef.current = false;
      });
    } else {
      suppressNextClickRef.current = false;
    }
  }, []);

  // Handle playing card
  const handlePlayCard = useCallback(
    (cardId: string, release?: CardReleaseHint) => {
      if (!canPlay || pendingActionId !== null) return;
      if (release) cardReleaseHints.set(releaseKey + cardId, release);
      audioManager.playCardHit();
      socketClient.playCard(cardId).catch((err) => {
        cardReleaseHints.reject(releaseKey + cardId);
        console.error("Failed to play card:", err);
      });
    },
    [canPlay, pendingActionId, audioManager, releaseKey]
  );

  // Reset hover, active drag, and cursor when turn/playability ends or on unmount
  useEffect(() => {
    if (!canPlay) {
      setHoveredCardId(null);
      resetDragMotion(motionRef.current);
      dragRef.current = null;
      lastDragDidHitRef.current = false;
      setDraggingCardId(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
    }
  }, [canPlay]);

  useEffect(() => {
    return () => {
      resetDragMotion(motionRef.current);
      cardReleaseHints.clear();
      activeTouches.current.clear();
      if (suppressRaf.current !== null) window.cancelAnimationFrame(suppressRaf.current);
      dragRef.current = null;
      lastDragDidHitRef.current = false;
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
    };
  }, []);

  // Global Pointer Up / Cancel / Blur listeners to release or cancel dragged card
  useEffect(() => {
    const cancelDrag = (event?: Event) => {
      if (event?.type === "blur") activeTouches.current.clear();
      else if (event && "pointerId" in event) activeTouches.current.delete((event as PointerEvent).pointerId);
      if (!dragRef.current || !acceptsDragPointer(dragRef.current.pointerId, event && "pointerId" in event ? (event as PointerEvent).pointerId : undefined)) {
        if (activeTouches.current.size === 0) clearSuppressNextClickSoon();
        return;
      }
      suppressNextClickRef.current = true;
      resetDragMotion(motionRef.current);
      dragRef.current = null;
      lastDragDidHitRef.current = false;
      setDraggingCardId(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
      if (activeTouches.current.size === 0) clearSuppressNextClickSoon();
    };

    const handlePointerUp = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || !acceptsDragPointer(current.pointerId, event.pointerId)) return;

      const gesture = current.touch ? classifyTouchCardSwipe(event.clientX - current.clientX, event.clientY - current.clientY, event.timeStamp - current.at) : null;
      const shouldPlay = canReleaseCard(current.dragged, lastDragDidHitRef.current, hitPointRef.current.z, canPlay, pendingActionId !== null) || !!(gesture?.play && current.dragged && lastDragDidHitRef.current && canPlay && pendingActionId === null);

      dragRef.current = null;
      lastDragDidHitRef.current = false;
      setDraggingCardId(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }

      if (shouldPlay) {
        const group = cardGroupRefs.current[current.cardId];
        group?.getWorldPosition(releaseWorld);
        handlePlayCard(current.cardId, group ? { x: releaseWorld.x, y: Math.max(0.025, releaseWorld.y), z: releaseWorld.z, spin: reduceEffects ? 0 : motionRef.current.vx * 0.22, slap: gesture?.slap && !reduceEffects, at: performance.now() } : undefined);
      }
      resetDragMotion(motionRef.current);

      clearSuppressNextClickSoon();
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      activeTouches.current.add(event.pointerId);
      if (activeTouches.current.size > 1) cancelDrag();
    };
    const up = (event: PointerEvent) => {
      handlePointerUp(event);
      activeTouches.current.delete(event.pointerId);
      if (activeTouches.current.size === 0) clearSuppressNextClickSoon();
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancelDrag);
    window.addEventListener("blur", cancelDrag);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancelDrag);
      window.removeEventListener("blur", cancelDrag);
    };
  }, [handlePlayCard, clearSuppressNextClickSoon, reduceEffects, releaseWorld, canPlay, pendingActionId]);

  // Dynamic Card Fan Transforms (spaced so corner indices & suits stay legible across all 3 cards)
  const getCardFanTransform = useCallback(
    (index: number, total: number) => {
      if (total === 1) {
        return { posX: 0, posY: 0, posZ: 0, rotZ: 0, rotY: 0 };
      }
      const offset = index - centerIndex;
      const posX = offset * 0.072;
      const posY = -Math.abs(offset) * 0.008;
      const posZ = Math.abs(offset) * 0.007;
      const rotZ = -offset * 0.095;
      const rotY = offset * 0.04;
      return { posX, posY, posZ, rotZ, rotY };
    },
    [centerIndex]
  );

  const fanTransforms = useMemo(() => Array.from({ length: count }, (_, index) => getCardFanTransform(index, count)), [count, getCardFanTransform]);

  // Smooth POV-aware hand framing + imperative drag tracking (zero allocations in useFrame)
  useFrame((state, delta) => {
    const lerpAlpha = Math.min(1, delta * 8);

    if (handGroupRef.current) {
      const t = state.clock.getElapsedTime();
      const breathOffset = reduceEffects ? 0 : Math.sin(t * 1.8) * 0.0025;

      const aspect = size.height > 0 ? size.width / size.height : 16 / 9;
      const isPortrait = aspect < 0.85;
      const handScale = isPortrait ? 0.84 : 0.92;

      let targetX = 0;
      let targetY = isPortrait ? 0.165 : 0.175;
      let targetZ = isPortrait ? 0.63 : 0.61;
      let targetRotX = -0.3;

      if (activePov === 2) {
        targetX = 0;
        targetY = 0.215;
        targetZ = 0.7;
        targetRotX = -0.32;
      } else if (activePov === 3) {
        targetX = 0;
        targetY = 0.24;
        targetZ = 0.34;
        targetRotX = -0.82;
      }

      handGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(handGroupRef.current.scale.x, handScale, lerpAlpha)
      );

      handGroupRef.current.position.x = THREE.MathUtils.lerp(
        handGroupRef.current.position.x,
        targetX,
        lerpAlpha
      );
      handGroupRef.current.position.y = THREE.MathUtils.lerp(
        handGroupRef.current.position.y,
        targetY + breathOffset,
        lerpAlpha
      );
      handGroupRef.current.position.z = THREE.MathUtils.lerp(
        handGroupRef.current.position.z,
        targetZ,
        lerpAlpha
      );
      handGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        handGroupRef.current.rotation.x,
        targetRotX,
        lerpAlpha
      );
    }

    const activeDrag = dragRef.current;
    if (activeDrag) {
      updateDragMotion(motionRef.current, pointer.x, pointer.y, delta, reduceEffects);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.ray.intersectPlane(dragPlane, hitPointRef.current);
      lastDragDidHitRef.current = hit !== null;

      if (hit !== null) {
        const dist = Math.hypot(
          pointer.x - activeDrag.startX,
          pointer.y - activeDrag.startY
        );

        if (!activeDrag.dragged && dist > 0.04) {
          activeDrag.dragged = true;
          suppressNextClickRef.current = true;
          setDraggingCardId(activeDrag.cardId);
          setHoveredCardId(null);
        }

        if (activeDrag.dragged && handGroupRef.current) {
          localHitRef.current.copy(hitPointRef.current);
          handGroupRef.current.worldToLocal(localHitRef.current);

          const cardGroup = cardGroupRefs.current[activeDrag.cardId];
          if (cardGroup) {
            const alpha = reduceEffects ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 24);
            cardGroup.position.x += (localHitRef.current.x + (reduceEffects ? 0 : motionRef.current.vx * 0.003) - cardGroup.position.x) * alpha;
            cardGroup.position.y += (localHitRef.current.y - cardGroup.position.y) * alpha;
            cardGroup.position.z += (localHitRef.current.z - cardGroup.position.z) * alpha;
            cardGroup.rotation.set(-Math.PI / 3 + motionRef.current.pitch, 0, motionRef.current.roll);
            cardGroup.scale.setScalar(1.05);
          }
        }
      }
    }

    // Keep non-dragged cards smoothly aligned to their fan + hover transform
    const cardLerp = Math.min(1, delta * 14);
    for (let i = 0; i < count; i++) {
      const card = cards[i];
      if (!card) continue;
      if (activeDrag && activeDrag.dragged && activeDrag.cardId === card.id) {
        continue;
      }

      const cardGroup = cardGroupRefs.current[card.id];
      if (!cardGroup) continue;

      const fan = fanTransforms[i];
      const isPlayable = canPlay && playableCardIds.includes(card.id) && pendingActionId === null;
      const isHovered = hoveredCardId === card.id && isPlayable && !draggingCardId;

      const targetPosX = fan.posX;
      const targetPosY = fan.posY + (isHovered ? 0.025 : 0);
      const targetPosZ = fan.posZ + (isHovered ? 0.015 : 0);

      cardGroup.position.x = THREE.MathUtils.lerp(cardGroup.position.x, targetPosX, cardLerp);
      cardGroup.position.y = THREE.MathUtils.lerp(cardGroup.position.y, targetPosY, cardLerp);
      cardGroup.position.z = THREE.MathUtils.lerp(cardGroup.position.z, targetPosZ, cardLerp);
      cardGroup.rotation.x = THREE.MathUtils.lerp(cardGroup.rotation.x, 0, cardLerp);
      cardGroup.rotation.y = THREE.MathUtils.lerp(cardGroup.rotation.y, fan.rotY, cardLerp);
      cardGroup.rotation.z = THREE.MathUtils.lerp(cardGroup.rotation.z, fan.rotZ, cardLerp);
      cardGroup.scale.setScalar(1);
    }
  });

  return (
    <group ref={handGroupRef} position={[0, 0.245, 0.62]} rotation={[-0.22, 0, 0]}>
      {/* 3D Cards Fanned in Hand */}
      {cards.map((card, i) => {
        const fan = fanTransforms[i];
        const isPlayable = canPlay && playableCardIds.includes(card.id) && pendingActionId === null;
        const isHovered = hoveredCardId === card.id && isPlayable && !draggingCardId;
        const isDragging = draggingCardId === card.id;
        const cardScale = isDragging || isHovered ? 1.05 : 0.98;

        return (
          <group
            key={card.id}
            ref={(el) => {
              cardGroupRefs.current[card.id] = el;
            }}
            position={[fan.posX, fan.posY, fan.posZ]}
            rotation={[0, fan.rotY, fan.rotZ]}
          >
            <Card3D
              card={card}
              scale={cardScale}
              isPlayable={isPlayable}
              suppressInternalHover={true}
              onClick={() => {
                if (suppressNextClickRef.current || dragRef.current?.dragged) {
                  return;
                }
                handlePlayCard(card.id);
              }}
              onPointerDown={(event) => {
                if (isPlayable && !dragRef.current && activeTouches.current.size === 0) {
                  resetDragMotion(motionRef.current);
                  lastDragDidHitRef.current = false;
                  dragRef.current = {
                    cardId: card.id,
                    pointerId: event.pointerId,
                    touch: event.pointerType === "touch",
                    clientX: event.clientX,
                    clientY: event.clientY,
                    at: event.timeStamp,
                    startX: pointer.x,
                    startY: pointer.y,
                    dragged: false
                  };
                }
              }}
              onPointerOver={() => {
                if (isPlayable && !dragRef.current && activeTouches.current.size === 0) {
                  setHoveredCardId(card.id);
                  audioManager.playCardSlide();
                }
              }}
              onPointerOut={() => {
                if (hoveredCardId === card.id) {
                  setHoveredCardId(null);
                }
              }}
            />
          </group>
        );
      })}
    </group>
  );
};
