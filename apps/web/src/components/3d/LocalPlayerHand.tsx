"use client";
import { responsiveHandFraming } from "../../presentation/camera-policy";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Card, getTrucoRank } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { classifyTouchCardSwipe } from "../../lib/touch-gameplay";
import { canReleaseCard, acceptsDragPointer, cardReleaseHints, CardReleaseHint, createDragMotion, resetDragMotion, updateDragMotion } from "./card-kinematics";
import { Card3D } from "./Card3D";
import { AudioManager } from "../../presentation/AudioManager";

export const localHandInteractionState = {
  hoveredIndex: -1,
  cardCount: 0,
  isDragging: false,
  dragWorldX: 0,
  dragWorldY: 0,
  dragWorldZ: 0,
  anchorX: -0.028,
  anchorY: 0.218,
  anchorZ: 0.605,
  anchorRotX: -0.24,
  hoverWorldX: 0,
  hoverWorldY: 0.22,
  hoverWorldZ: 0.60
};

export const localCardThrowState = {
  active: false,
  card: null as Card | null,
  cardId: "",
  startX: 0,
  startY: 0.22,
  startZ: 0.60,
  startRotZ: 0,
  releaseX: 0.02,
  releaseY: 0.185,
  releaseZ: 0.43,
  startAt: 0,
  grabAt: 0,
  releaseAt: 0,
  finishAt: 0
};

const _cardWorldScratch = new THREE.Vector3();
const _hoverWorldScratch = new THREE.Vector3();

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
  const handFraming = useMemo(() => responsiveHandFraming(size.width, size.height), [size.width, size.height]);
  const pendingActionId = useGameStore((s) => s.pendingActionId);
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

  // Handle playing card (triggers 3-stage POV right-hand grab -> carry -> flick on click)
  const handlePlayCard = useCallback(
    (cardId: string, release?: CardReleaseHint) => {
      if (!canPlay || pendingActionId !== null) return;
      if (release) {
        cardReleaseHints.set(releaseKey + cardId, release);
      } else if (!reduceEffects) {
        let clickedCard: Card | null = null;
        for (let i = 0; i < cards.length; i++) {
          if (cards[i]?.id === cardId) {
            clickedCard = cards[i];
            break;
          }
        }
        const cardGroup = cardGroupRefs.current[cardId];
        if (clickedCard && cardGroup) {
          cardGroup.getWorldPosition(_cardWorldScratch);
          const now = performance.now();
          const releaseX = 0.02;
          const releaseY = 0.185;
          const releaseZ = 0.43;
          localCardThrowState.active = true;
          localCardThrowState.card = clickedCard;
          localCardThrowState.cardId = cardId;
          localCardThrowState.startX = _cardWorldScratch.x;
          localCardThrowState.startY = _cardWorldScratch.y;
          localCardThrowState.startZ = _cardWorldScratch.z;
          localCardThrowState.startRotZ = cardGroup.rotation.z;
          localCardThrowState.releaseX = releaseX;
          localCardThrowState.releaseY = releaseY;
          localCardThrowState.releaseZ = releaseZ;
          localCardThrowState.startAt = now;
          localCardThrowState.grabAt = now + 95;
          localCardThrowState.releaseAt = now + 225;
          localCardThrowState.finishAt = now + 480;
          cardReleaseHints.set(releaseKey + cardId, {
            x: releaseX,
            y: releaseY,
            z: releaseZ,
            spin: clickedCard.value % 2 ? -0.48 : 0.48,
            slap: getTrucoRank(clickedCard) >= 11,
            at: now
          });
        }
      }
      audioManager.playCardHit();
      socketClient.playCard(cardId).catch((err) => {
        cardReleaseHints.reject(releaseKey + cardId);
        if (localCardThrowState.cardId === cardId) {
          localCardThrowState.active = false;
        }
        console.error("Failed to play card:", err);
      });
    },
    [canPlay, pendingActionId, audioManager, releaseKey, reduceEffects, cards]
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
      localCardThrowState.active = false;
      localCardThrowState.card = null;
      localCardThrowState.cardId = "";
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

  // Converged single-hand radial pinch fan (-6°, 0°, +6°) with monotonic Z-shingling (LT-212)
  const getCardFanTransform = useCallback(
    (index: number, total: number) => {
      if (total === 1) {
        return { posX: 0, posY: 0, posZ: 0, rotZ: 0, rotY: 0 };
      }
      const offset = index - centerIndex;
      const posX = offset * 0.044;
      const posY = -Math.abs(offset) * 0.011;
      const posZ = offset * 0.0028;
      const rotZ = -offset * 0.1047;
      const rotY = offset * 0.032;
      return { posX, posY, posZ, rotZ, rotY };
    },
    [centerIndex]
  );

  const fanTransforms = useMemo(() => Array.from({ length: count }, (_, index) => getCardFanTransform(index, count)), [count, getCardFanTransform]);

  // Smooth POV-aware hand framing + imperative drag tracking (zero allocations in useFrame)
  useFrame((state, delta) => {
    const lerpAlpha = Math.min(1, delta * 8);
    const now = performance.now();

    if (handGroupRef.current) {
      const t = state.clock.getElapsedTime();
      const breathOffset = reduceEffects ? 0 : Math.sin(t * 1.8) * 0.0025;

      const handScale = handFraming.scale;
      const targetX = handFraming.x;
      const targetY = handFraming.y;
      const targetZ = handFraming.z;
      const targetRotX = handFraming.rotationX;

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

      localHandInteractionState.anchorX = handGroupRef.current.position.x;
      localHandInteractionState.anchorY = handGroupRef.current.position.y;
      localHandInteractionState.anchorZ = handGroupRef.current.position.z;
      localHandInteractionState.anchorRotX = handGroupRef.current.rotation.x;
    }

    const activeDrag = dragRef.current;
    let hoveredIdx = -1;
    let hoveredCardGroup: THREE.Group | null = null;
    if (hoveredCardId) {
      for (let i = 0; i < count; i++) {
        if (cards[i]?.id === hoveredCardId) {
          hoveredIdx = i;
          hoveredCardGroup = cardGroupRefs.current[hoveredCardId] ?? null;
          break;
        }
      }
    }
    localHandInteractionState.cardCount = count;
    localHandInteractionState.hoveredIndex = hoveredIdx;
    localHandInteractionState.isDragging = Boolean(activeDrag && activeDrag.dragged);
    if (hoveredCardGroup) {
      hoveredCardGroup.getWorldPosition(_hoverWorldScratch);
      localHandInteractionState.hoverWorldX = _hoverWorldScratch.x;
      localHandInteractionState.hoverWorldY = _hoverWorldScratch.y;
      localHandInteractionState.hoverWorldZ = _hoverWorldScratch.z;
    }

    if (activeDrag) {
      updateDragMotion(motionRef.current, pointer.x, pointer.y, delta, reduceEffects);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.ray.intersectPlane(dragPlane, hitPointRef.current);
      lastDragDidHitRef.current = hit !== null;

      if (hit !== null) {
        if (activeDrag.dragged) {
          localHandInteractionState.dragWorldX = hitPointRef.current.x;
          localHandInteractionState.dragWorldY = hitPointRef.current.y;
          localHandInteractionState.dragWorldZ = hitPointRef.current.z;
        }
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
            cardGroup.visible = true;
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

      // While FirstPersonArms right hand carries & flicks the clicked card, hide the source slot
      cardGroup.visible = !(
        localCardThrowState.active &&
        localCardThrowState.cardId === card.id &&
        now < localCardThrowState.releaseAt
      );

      const fan = fanTransforms[i];
      const isPlayable = canPlay && playableCardIds.includes(card.id) && pendingActionId === null;
      const isHovered = hoveredCardId === card.id && isPlayable && !draggingCardId;

      const targetPosX = fan.posX;
      const targetPosY = fan.posY + (isHovered ? 0.028 : 0);
      const targetPosZ = fan.posZ + (isHovered ? 0.016 : 0);
      const targetHoverRotX = isHovered ? 0.11 : 0;

      cardGroup.position.x = THREE.MathUtils.lerp(cardGroup.position.x, targetPosX, cardLerp);
      cardGroup.position.y = THREE.MathUtils.lerp(cardGroup.position.y, targetPosY, cardLerp);
      cardGroup.position.z = THREE.MathUtils.lerp(cardGroup.position.z, targetPosZ, cardLerp);
      cardGroup.rotation.x = THREE.MathUtils.lerp(cardGroup.rotation.x, targetHoverRotX, cardLerp);
      cardGroup.rotation.y = THREE.MathUtils.lerp(cardGroup.rotation.y, fan.rotY, cardLerp);
      cardGroup.rotation.z = THREE.MathUtils.lerp(cardGroup.rotation.z, fan.rotZ, cardLerp);
      cardGroup.scale.setScalar(1);
    }
  });

  return (
    <group ref={handGroupRef} position={[handFraming.x, handFraming.y, handFraming.z]} rotation={[handFraming.rotationX, 0, 0]}>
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
