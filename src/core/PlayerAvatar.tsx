"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { PlayerState, SpatialChatEntry } from "@/sdk/types";

interface PlayerAvatarProps {
  player: PlayerState;
  isSelf: boolean;
  bubble?: SpatialChatEntry;
}

export function PlayerAvatar({ player, isSelf, bubble }: PlayerAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const targetPos = useRef(new THREE.Vector3(...player.position));
  targetPos.current.set(...player.position);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (isSelf) {
      groupRef.current.position.set(...player.position);
      groupRef.current.rotation.y = player.rotationY;
    } else {
      groupRef.current.position.lerp(targetPos.current, Math.min(1, delta * 12));
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        player.rotationY,
        Math.min(1, delta * 12),
      );
    }
  });

  return (
    <group ref={groupRef} position={player.position}>
      {/* Cozy winter sweater torso */}
      <mesh position={[0, 0.65, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.48, 8, 12]} />
        <meshStandardMaterial color={player.color} roughness={0.85} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.23, 14, 14]} />
        <meshStandardMaterial color="#f5d0b5" roughness={0.75} />
      </mesh>

      {/* Winter beanie + pom-pom */}
      <mesh position={[0, 1.48, 0]} castShadow>
        <coneGeometry args={[0.24, 0.3, 12]} />
        <meshStandardMaterial color={player.hatColor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.95} />
      </mesh>

      {/* Held item prop (e.g., hot cocoa / mulled wine) */}
      {player.heldItem && (
        <group position={[0.38, 0.78, 0.18]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.16, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.02, 10]} />
            <meshStandardMaterial color="#fef3c7" />
          </mesh>
        </group>
      )}

      {/* Floating name tag + spatial chat bubble */}
      <Html
        position={[0, 2.05, 0]}
        center
        distanceFactor={10}
        zIndexRange={[1, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className="flex flex-col items-center gap-1 select-none">
          {bubble && (
            <div
              className="max-w-[200px] rounded-xl border border-amber-200/30 bg-stone-950/90 px-2.5 py-1 text-center text-xs text-amber-50 shadow-lg backdrop-blur"
              style={{ opacity: Math.max(0.25, bubble.clarity) }}
            >
              {bubble.text}
            </div>
          )}
          <div className="flex items-center gap-1 rounded-full bg-stone-950/75 px-2 py-0.5 text-[11px] font-medium text-amber-100 whitespace-nowrap">
            <span>{player.name}</span>
            {player.role === "bartender" && (
              <span className="rounded bg-amber-500/25 px-1 text-[10px] text-amber-300">
                Bartender
              </span>
            )}
            {player.heldItem && (
              <span className="text-[10px] text-amber-200/80">
                · {player.heldItem}
              </span>
            )}
          </div>
        </div>
      </Html>
    </group>
  );
}
