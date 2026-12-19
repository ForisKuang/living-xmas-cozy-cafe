"use client";

import React from "react";
import { Canvas } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useWorldContext } from "./WorldProvider";
import { ModuleErrorBoundary } from "./ModuleErrorBoundary";
import { PlayerAvatar } from "./PlayerAvatar";
import { LocalPlayerController } from "./LocalPlayerController";
import type { PortalDefinition } from "@/sdk/types";

function PortalMarker({ portal }: { portal: PortalDefinition }) {
  const { rooms, switchRoom, setActivePortalPrompt } = useWorldContext();
  const targetExists = rooms.some((r) => r.slug === portal.targetRoomSlug);

  const handleClick = () => {
    if (targetExists) {
      switchRoom(portal.targetRoomSlug);
    } else {
      setActivePortalPrompt(portal);
    }
  };

  return (
    <group
      position={portal.position}
      rotation={[0, portal.rotationY ?? 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        handleClick();
      }}
    >
      {/* Wooden doorway arch */}
      <mesh position={[-0.9, 1.35, 0]} castShadow>
        <boxGeometry args={[0.2, 2.7, 0.25]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0.9, 1.35, 0]} castShadow>
        <boxGeometry args={[0.2, 2.7, 0.25]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.65, 0]} castShadow>
        <boxGeometry args={[2.0, 0.22, 0.3]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.3, 0]}>
        <planeGeometry args={[1.6, 2.4]} />
        <meshStandardMaterial
          color={targetExists ? "#f59e0b" : "#1e293b"}
          emissive={targetExists ? "#b45309" : "#0f172a"}
          emissiveIntensity={targetExists ? 0.5 : 0.25}
          transparent
          opacity={0.75}
        />
      </mesh>
      <Html position={[0, 2.2, 0.2]} center distanceFactor={11} zIndexRange={[1, 0]}>
        <button
          type="button"
          onClick={handleClick}
          className="cursor-pointer rounded-full border border-amber-300/40 bg-stone-950/90 px-3 py-1 text-xs font-medium text-amber-100 shadow-lg backdrop-blur hover:bg-amber-900/80 whitespace-nowrap"
        >
          {portal.label}
          {!targetExists && (
            <span className="ml-1.5 text-[10px] text-amber-400">
              (Open PR)
            </span>
          )}
        </button>
      </Html>
    </group>
  );
}

function SceneContent() {
  const {
    activeRoom,
    roomInteractables,
    players,
    selfId,
    latestBubbleByPlayer,
    nearestInteractable,
    activeInteractableSlug,
    setActiveInteractableSlug,
  } = useWorldContext();

  const RoomComp = activeRoom.Component;

  return (
    <>
      <color attach="background" args={[activeRoom.skyColor ?? "#0c1222"]} />
      <ambientLight intensity={0.65} color={activeRoom.ambientColor ?? "#fde68a"} />
      <directionalLight
        position={[6, 12, 8]}
        intensity={0.9}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Community / Seed Room */}
      <ModuleErrorBoundary moduleSlug={activeRoom.slug} mode="3d">
        <RoomComp roomSlug={activeRoom.slug} />
      </ModuleErrorBoundary>

      {/* Expansion Portals */}
      {(activeRoom.portals ?? []).map((portal) => (
        <PortalMarker key={portal.id} portal={portal} />
      ))}

      {/* Room Interactables */}
      {roomInteractables.map((item) => {
        const ItemComp = item.Component;
        const isNear = nearestInteractable?.slug === item.slug;
        const isOpen = activeInteractableSlug === item.slug;
        return (
          <group key={item.slug} position={item.position}>
            <ModuleErrorBoundary moduleSlug={item.slug} mode="3d">
              <ItemComp
                slug={item.slug}
                isNear={isNear}
                isOpen={isOpen}
                openOverlay={() => setActiveInteractableSlug(item.slug)}
                closeOverlay={() => setActiveInteractableSlug(null)}
              />
            </ModuleErrorBoundary>
          </group>
        );
      })}

      {/* Multiplayer Avatars */}
      {Object.values(players).map((player) => (
        <PlayerAvatar
          key={player.id}
          player={player}
          isSelf={player.id === selfId}
          bubble={latestBubbleByPlayer[player.id]}
        />
      ))}

      <LocalPlayerController />
    </>
  );
}

export function WorldCanvas() {
  return (
    <div className="h-full w-full" data-testid="world-canvas">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 7.2, 11.5], fov: 48 }}
      >
        <SceneContent />
      </Canvas>
    </div>
  );
}
