"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Card } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { Card3D } from "./Card3D";
import { AudioManager } from "../../presentation/AudioManager";

interface LocalPlayerHandProps {
  cards: readonly Card[];
  canPlay: boolean;
  playableCardIds: readonly string[];
}

interface ActiveDrag {
  cardId: string;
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

  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);

  const handGroupRef = useRef<THREE.Group>(null);
  const cardGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const dragRef = useRef<ActiveDrag | null>(null);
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
      window.requestAnimationFrame(() => {
        suppressNextClickRef.current = false;
      });
    } else {
      suppressNextClickRef.current = false;
    }
  }, []);

  // Handle playing card
  const handlePlayCard = useCallback(
    (cardId: string) => {
      if (!canPlay || pendingActionId !== null) return;
      audioManager.playCardHit();
      socketClient.playCard(cardId).catch((err) => {
        console.error("Failed to play card:", err);
      });
    },
    [canPlay, pendingActionId, audioManager]
  );

  // Reset hover, active drag, and cursor when turn/playability ends or on unmount
  useEffect(() => {
    if (!canPlay) {
      setHoveredCardId(null);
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
      dragRef.current = null;
      lastDragDidHitRef.current = false;
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
    };
  }, []);

  // Global Pointer Up / Cancel / Blur listeners to release or cancel dragged card
  useEffect(() => {
    const cancelDrag = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      lastDragDidHitRef.current = false;
      setDraggingCardId(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }
      clearSuppressNextClickSoon();
    };

    const handlePointerUp = () => {
      const current = dragRef.current;
      if (!current) return;

      const shouldPlay =
        current.dragged &&
        lastDragDidHitRef.current &&
        hitPointRef.current.z < 0.55;

      dragRef.current = null;
      lastDragDidHitRef.current = false;
      setDraggingCardId(null);
      if (typeof document !== "undefined") {
        document.body.style.cursor = "default";
      }

      if (shouldPlay) {
        handlePlayCard(current.cardId);
      }

      clearSuppressNextClickSoon();
    };

    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", cancelDrag);
    window.addEventListener("blur", cancelDrag);
    return () => {
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", cancelDrag);
      window.removeEventListener("blur", cancelDrag);
    };
  }, [handlePlayCard, clearSuppressNextClickSoon]);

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

  // Smooth POV-aware hand framing + imperative drag tracking (zero allocations in useFrame)
  useFrame((state, delta) => {
    const lerpAlpha = Math.min(1, delta * 8);

    if (handGroupRef.current) {
      const t = state.clock.getElapsedTime();
      const breathOffset = Math.sin(t * 1.8) * 0.0025;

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
            cardGroup.position.set(
              localHitRef.current.x,
              localHitRef.current.y,
              localHitRef.current.z
            );
            cardGroup.rotation.set(-Math.PI / 3, 0, 0);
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

      const fan = getCardFanTransform(i, count);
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
        const fan = getCardFanTransform(i, count);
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
              onPointerDown={() => {
                if (isPlayable) {
                  lastDragDidHitRef.current = false;
                  dragRef.current = {
                    cardId: card.id,
                    startX: pointer.x,
                    startY: pointer.y,
                    dragged: false
                  };
                }
              }}
              onPointerOver={() => {
                if (isPlayable && !dragRef.current) {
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
