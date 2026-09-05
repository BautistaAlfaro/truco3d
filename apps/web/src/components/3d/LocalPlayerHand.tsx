"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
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

interface DragState {
  cardId: string;
  startPointer: { x: number; y: number };
  dragged: boolean;
}

export const LocalPlayerHand: React.FC<LocalPlayerHandProps> = ({
  cards,
  canPlay,
  playableCardIds
}) => {
  const { camera, raycaster, pointer } = useThree();
  const pendingActionId = useGameStore((s) => s.pendingActionId);

  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const handGroupRef = useRef<THREE.Group>(null);
  const audioManager = AudioManager.getInstance();

  const count = cards.length;
  const centerIndex = (count - 1) / 2;

  // Table surface plane for physical card drag raycasting (tabletop at Y = -0.35)
  const dragPlane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.35));
  const currentDragWorldPos = useRef(new THREE.Vector3());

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

  // Global Pointer Up listener to release dragged card
  useEffect(() => {
    const handlePointerUp = () => {
      if (!dragState) return;

      const wasDragged = dragState.dragged;
      const targetCardId = dragState.cardId;
      const finalPos = currentDragWorldPos.current;

      setDragState(null);

      if (wasDragged) {
        // If dropped over table felt (Z < 1.75 and radius from table center < 2.5)
        const distFromCenter = Math.sqrt(finalPos.x * finalPos.x + finalPos.z * finalPos.z);
        if (finalPos.z < 1.75 && distFromCenter < 2.5) {
          handlePlayCard(targetCardId);
        } else {
          // Dropped outside play zone -> Spring back to hand
          audioManager.playCardSlide();
        }
      }
    };

    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, [dragState, handlePlayCard, audioManager]);

  // Per-frame drag raycasting
  useFrame(() => {
    if (dragState) {
      raycaster.setFromCamera(pointer, camera);
      const hitPoint = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(dragPlane.current, hitPoint)) {
        // Clamp drag area so cards don't fly offscreen
        hitPoint.x = THREE.MathUtils.clamp(hitPoint.x, -2.0, 2.0);
        hitPoint.z = THREE.MathUtils.clamp(hitPoint.z, -1.5, 2.6);
        hitPoint.y = -0.32; // Float slightly above felt
        currentDragWorldPos.current.copy(hitPoint);

        // Check if moved enough to qualify as dragging
        const dx = pointer.x - dragState.startPointer.x;
        const dy = pointer.y - dragState.startPointer.y;
        if (!dragState.dragged && Math.sqrt(dx * dx + dy * dy) > 0.02) {
          setDragState((s) => (s ? { ...s, dragged: true } : null));
        }
      }
    }
  });

  // Calculate dynamic fan configuration per card count
  const getCardFanTransform = (index: number, total: number) => {
    if (total === 1) {
      return { posX: 0, posY: 0, posZ: 0, rotZ: 0, rotY: 0 };
    }
    if (total === 2) {
      const dir = index === 0 ? -1 : 1;
      return {
        posX: dir * 0.12,
        posY: 0,
        posZ: dir * 0.01,
        rotZ: -dir * 0.11, // ~6.3 degrees
        rotY: dir * 0.05
      };
    }
    // 3 Cards: -12°, 0°, +12° fan
    const offset = index - centerIndex;
    return {
      posX: offset * 0.22,
      posY: -Math.abs(offset) * 0.015,
      posZ: -Math.abs(offset) * 0.018,
      rotZ: -offset * 0.21, // ~12 degrees
      rotY: offset * 0.08   // subtle concave curve toward player's eyes
    };
  };

  return (
    <group ref={handGroupRef} position={[0, -0.06, 2.52]} rotation={[-0.38, 0, 0]}>
      {/* First-Person Forearms and Hands Supporting the Hand */}
      {count > 0 && (
        <group position={[0, -0.28, -0.05]} scale={[0.42, 0.42, 0.42]}>
          {/* Left Arm & Hand */}
          <group position={[-0.42, -0.25, 0.05]} rotation={[0.45, 0.15, -0.15]}>
            <mesh position={[0, -0.38, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.22, 0.85, 14]} />
              <meshStandardMaterial color="#3e2318" roughness={0.78} />
            </mesh>
            {/* Leather Wristband */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 0.1, 14]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.25} />
            </mesh>
            {/* Left Hand Holding Left Edge */}
            <mesh position={[0.14, 0.18, 0.04]} rotation={[0, 0, 0.25]} castShadow>
              <boxGeometry args={[0.22, 0.18, 0.14]} />
              <meshStandardMaterial color="#4d2c1d" roughness={0.72} />
            </mesh>
          </group>

          {/* Right Arm & Hand */}
          <group position={[0.42, -0.25, 0.05]} rotation={[0.45, -0.15, 0.15]}>
            <mesh position={[0, -0.38, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.22, 0.85, 14]} />
              <meshStandardMaterial color="#3e2318" roughness={0.78} />
            </mesh>
            {/* Leather Wristband */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 0.1, 14]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.25} />
            </mesh>
            {/* Right Hand Ready */}
            <mesh position={[-0.14, 0.18, 0.04]} rotation={[0, 0, -0.25]} castShadow>
              <boxGeometry args={[0.22, 0.18, 0.14]} />
              <meshStandardMaterial color="#4d2c1d" roughness={0.72} />
            </mesh>
          </group>
        </group>
      )}

      {/* 3D Cards Fanned in Hand */}
      {cards.map((card, i) => {
        const fan = getCardFanTransform(i, count);
        const isPlayable = canPlay && playableCardIds.includes(card.id) && pendingActionId === null;
        const isHovered = hoveredCardId === card.id && isPlayable;
        const isDragging = dragState?.cardId === card.id && dragState.dragged;

        // Hover elevates card slightly and steps toward camera
        let posX = fan.posX;
        let posY = fan.posY + (isHovered ? 0.06 : 0);
        let posZ = fan.posZ + (isHovered ? 0.03 : 0);
        let rotX = 0;
        let rotY = fan.rotY;
        let rotZ = fan.rotZ;
        let cardScale = isHovered ? 0.28 : 0.26;

        // When actively dragged, render at projected world position
        if (isDragging) {
          // Convert world drag position into local hand group coordinates
          const localHit = handGroupRef.current
            ? handGroupRef.current.worldToLocal(currentDragWorldPos.current.clone())
            : new THREE.Vector3(0, 0, 0);

          posX = localHit.x;
          posY = localHit.y;
          posZ = localHit.z;
          rotX = -Math.PI / 3; // Tilt flat to look like it's hovering over the table
          rotZ = 0;
          cardScale = 0.29;
        }

        return (
          <group
            key={card.id}
            position={[posX, posY, posZ]}
            rotation={[rotX, rotY, rotZ]}
          >
            <Card3D
              card={card}
              scale={cardScale}
              isPlayable={isPlayable}
              suppressInternalHover={true}
              onClick={() => {
                if (!dragState?.dragged) {
                  handlePlayCard(card.id);
                }
              }}
              onPointerDown={() => {
                if (isPlayable) {
                  setDragState({
                    cardId: card.id,
                    startPointer: { x: pointer.x, y: pointer.y },
                    dragged: false
                  });
                }
              }}
              onPointerOver={() => {
                if (isPlayable && !dragState) {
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
