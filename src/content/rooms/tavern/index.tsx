"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { defineRoom } from "@sdk";

function Fireplace() {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 0.92 + Math.sin(t * 7.5) * 0.08 + Math.cos(t * 13) * 0.05;
    if (flameRef.current) {
      flameRef.current.scale.set(1, flicker, 1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 2.6 * flicker;
    }
  });

  return (
    <group position={[-6.8, 0, -2.5]} rotation={[0, Math.PI / 2, 0]}>
      {/* Stone chimney */}
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 3.6, 1.1]} />
        <meshStandardMaterial color="#57534e" roughness={0.95} />
      </mesh>
      {/* Mantle */}
      <mesh position={[0, 1.75, 0.58]} castShadow>
        <boxGeometry args={[2.9, 0.18, 0.35]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Firebox recess */}
      <mesh position={[0, 0.72, 0.42]}>
        <boxGeometry args={[1.5, 1.15, 0.35]} />
        <meshStandardMaterial color="#1c1917" roughness={1} />
      </mesh>
      {/* Glowing flame */}
      <mesh ref={flameRef} position={[0, 0.62, 0.52]}>
        <coneGeometry args={[0.38, 0.75, 7]} />
        <meshStandardMaterial
          color="#f97316"
          emissive="#ea580c"
          emissiveIntensity={1.6}
          roughness={0.4}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[0, 1.1, 1.1]}
        color="#fb923c"
        intensity={2.6}
        distance={11}
      />
    </group>
  );
}

function ChristmasTree({ position }: { position: [number, number, number] }) {
  const ornaments: [number, number, number, string][] = [
    [0.55, 1.1, 0.35, "#dc2626"],
    [-0.5, 1.25, 0.4, "#facc15"],
    [0.35, 1.9, -0.35, "#dc2626"],
    [-0.35, 2.0, 0.3, "#38bdf8"],
    [0.2, 2.6, 0.25, "#facc15"],
  ];

  return (
    <group position={position}>
      {/* Trunk */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.24, 0.7, 8]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Pine tiers */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <coneGeometry args={[1.15, 1.4, 9]} />
        <meshStandardMaterial color="#14532d" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow>
        <coneGeometry args={[0.88, 1.2, 9]} />
        <meshStandardMaterial color="#166534" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <coneGeometry args={[0.58, 0.95, 9]} />
        <meshStandardMaterial color="#15803d" roughness={0.9} />
      </mesh>
      {/* Star topper */}
      <mesh position={[0, 3.35, 0]}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial
          color="#fde047"
          emissive="#facc15"
          emissiveIntensity={1.4}
        />
      </mesh>
      {/* Ornaments */}
      {ornaments.map(([x, y, z, color], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function CozyTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Table top */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.1, 14]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      {/* Pedestal */}
      <mesh position={[0, 0.39, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 0.78, 10]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Candle */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.18, 8]} />
        <meshStandardMaterial color="#fef3c7" />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Stools */}
      {[
        [-1.1, 0],
        [1.1, 0],
        [0, 1.1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[sx, 0.3, sz]} castShadow>
          <cylinderGeometry args={[0.24, 0.22, 0.6, 10]} />
          <meshStandardMaterial color="#92400e" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function GentleSnowOutside() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        x: ((i * 37) % 14) - 7,
        y: ((i * 19) % 6) + 0.5,
        z: -8.6 - ((i * 13) % 3) * 0.6,
        speed: 0.45 + (i % 4) * 0.15,
      })),
    [],
  );

  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, delta) => {
    flakes.forEach((f, i) => {
      const m = refs.current[i];
      if (!m) return;
      m.position.y -= f.speed * delta;
      if (m.position.y < 0.2) m.position.y = 6.2;
    });
  });

  return (
    <group>
      {flakes.map((f, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[f.x, f.y, f.z]}
        >
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function TavernRoom() {
  return (
    <group>
      {/* Warm wooden floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 14]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.9} />
      </mesh>

      {/* Cozy woven rug in front of the hearth */}
      <mesh position={[-3.2, 0.015, -1.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.95} />
      </mesh>

      {/* Back & side timber walls */}
      <mesh position={[0, 2.2, -7]} receiveShadow>
        <boxGeometry args={[16, 4.4, 0.3]} />
        <meshStandardMaterial color="#3b2314" roughness={0.92} />
      </mesh>
      <mesh position={[-8, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.3, 4.4, 14]} />
        <meshStandardMaterial color="#3b2314" roughness={0.92} />
      </mesh>
      <mesh position={[8, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.3, 4.4, 14]} />
        <meshStandardMaterial color="#3b2314" roughness={0.92} />
      </mesh>

      {/* Snowy night window on back wall */}
      <mesh position={[-2.2, 2.4, -6.82]}>
        <planeGeometry args={[3.2, 1.8]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive="#1e3a8a"
          emissiveIntensity={0.45}
        />
      </mesh>

      <Fireplace />
      <ChristmasTree position={[6.1, 0, -5.2]} />
      <CozyTable position={[-2.8, 0, 2.4]} />
      <CozyTable position={[3.2, 0, 2.6]} />
      <GentleSnowOutside />
    </group>
  );
}

export default defineRoom({
  slug: "tavern",
  title: "The Hearth & Mug Tavern",
  description:
    "A warm winter hangout—order cocoa at the bar, chat nearby, or open a PR to build a new room.",
  spawnPosition: [0, 0, 3.6],
  bounds: { minX: -6.8, maxX: 6.8, minZ: -5.8, maxZ: 5.8 },
  ambientColor: "#fde68a",
  skyColor: "#0c1222",
  portals: [
    {
      id: "to-town-square",
      label: "Snowy Town Square",
      position: [-4.4, 0, -6.7],
      rotationY: 0,
      targetRoomSlug: "town-square",
      comingSoonPrompt:
        'Add a new outdoor 3D room at src/content/rooms/town-square/index.tsx using defineRoom() with snow-covered pine trees, warm streetlamps, a frozen pond, and a portal back to "tavern".',
    },
    {
      id: "to-arcade",
      label: "Backroom Arcade",
      position: [7.6, 0, 0.5],
      rotationY: -Math.PI / 2,
      targetRoomSlug: "arcade",
      comingSoonPrompt:
        'Add a cozy retro arcade room at src/content/rooms/arcade/index.tsx using defineRoom(), plus a playable mini-game interactable in src/content/interactables/ with a Supabase leaderboard via usePersistentState().',
    },
  ],
  Component: TavernRoom,
});
