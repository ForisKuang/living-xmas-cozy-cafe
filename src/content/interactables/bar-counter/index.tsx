"use client";

import React, { useCallback } from "react";
import { Html } from "@react-three/drei";
import {
  defineInteractable,
  useEmitRoomEvent,
  usePersistentState,
  useRoomEvent,
  useRoomLiveState,
  useWorld,
  type InteractableComponentProps,
  type InteractableOverlayProps,
} from "@sdk";

const NAMESPACE = "bar-counter";

const MENU = [
  { id: "Hot Cocoa", description: "Rich chocolate with toasted marshmallows" },
  { id: "Mulled Wine", description: "Warm spiced cider & cinnamon stick" },
  { id: "Spiced Eggnog", description: "Creamy holiday classic with nutmeg" },
  { id: "Gingerbread", description: "Freshly baked spiced tavern cookie" },
];

interface BarOrder {
  id: string;
  guestId: string;
  guestName: string;
  item: string;
  createdAt: number;
}

interface BartenderClaim {
  playerId: string;
  playerName: string;
}

function BarCounterMesh({ isNear, openOverlay }: InteractableComponentProps) {
  const [bartender] = useRoomLiveState<BartenderClaim | null>(
    NAMESPACE,
    "bartender",
    null,
  );
  const { selfId, updateProfile } = useWorld();

  // Listen for a bartender serving us our ordered drink
  const handleServed = useCallback(
    (payload: { guestId: string; item: string }) => {
      if (payload.guestId === selfId) {
        updateProfile({ heldItem: payload.item });
      }
    },
    [selfId, updateProfile],
  );
  useRoomEvent<{ guestId: string; item: string }>(
    NAMESPACE,
    "order_served",
    handleServed,
  );

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        openOverlay();
      }}
    >
      {/* Main oak counter */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 1.1, 1.0]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Polished counter top */}
      <mesh position={[0, 1.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.1, 1.18]} />
        <meshStandardMaterial color="#78350f" roughness={0.55} />
      </mesh>
      {/* Warm mugs on the counter */}
      {[-1.3, -0.4, 0.9].map((x, idx) => (
        <mesh key={idx} position={[x, 1.26, 0.15]} castShadow>
          <cylinderGeometry args={[0.08, 0.07, 0.18, 10]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.6} />
        </mesh>
      ))}
      {/* Warm overhead pendant glow */}
      <pointLight
        position={[0, 2.3, 0.2]}
        color="#fcd34d"
        intensity={1.8}
        distance={7}
      />
      <Html position={[0, 2.05, 0]} center distanceFactor={10} zIndexRange={[1, 0]}>
        <button
          type="button"
          onClick={openOverlay}
          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium shadow-lg backdrop-blur whitespace-nowrap transition ${
            isNear
              ? "border-amber-300 bg-amber-500 text-stone-950"
              : "border-amber-200/30 bg-stone-950/85 text-amber-100 hover:bg-stone-900"
          }`}
        >
          Tavern Bar
          {bartender ? ` · ${bartender.playerName} on duty` : " · Open"}
        </button>
      </Html>
    </group>
  );
}

function BarCounterOverlay({ onClose }: InteractableOverlayProps) {
  const { selfId, selfPlayer, updateProfile } = useWorld();
  const [bartender, setBartender] = useRoomLiveState<BartenderClaim | null>(
    NAMESPACE,
    "bartender",
    null,
  );
  const [orders, setOrders] = useRoomLiveState<BarOrder[]>(
    NAMESPACE,
    "orders",
    [],
  );
  const emit = useEmitRoomEvent(NAMESPACE);

  // Durable lifetime counter backed by Supabase (or in-memory dev fallback)
  const servedStats = usePersistentState<{ totalServed: number }>(
    NAMESPACE,
    "stats",
    { totalServed: 0 },
  );

  const isBartender = bartender?.playerId === selfId;

  const toggleBartender = () => {
    if (isBartender) {
      setBartender(null);
      updateProfile({ role: null });
    } else {
      setBartender({ playerId: selfId, playerName: selfPlayer.name });
      updateProfile({ role: "bartender" });
    }
  };

  const placeOrder = (item: string) => {
    if (!bartender) {
      // Self-serve if no bartender is currently on duty
      updateProfile({ heldItem: item });
      void servedStats.save({ totalServed: servedStats.value.totalServed + 1 });
      return;
    }
    const nextOrder: BarOrder = {
      id: `${Date.now()}-${selfId.slice(0, 5)}`,
      guestId: selfId,
      guestName: selfPlayer.name,
      item,
      createdAt: Date.now(),
    };
    setOrders([...orders.slice(-7), nextOrder]);
  };

  const serveOrder = (order: BarOrder) => {
    setOrders(orders.filter((o) => o.id !== order.id));
    emit("order_served", { guestId: order.guestId, item: order.item });
    void servedStats.save({ totalServed: servedStats.value.totalServed + 1 });
  };

  return (
    <div className="rounded-2xl border border-amber-300/30 bg-stone-950/95 p-5 text-amber-50 shadow-2xl backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">The Hearth &amp; Mug Bar</h2>
          <p className="text-xs text-stone-400">
            {servedStats.value.totalServed} warm treats served all-time
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg px-2 py-0.5 text-xs text-stone-400 hover:bg-stone-800 hover:text-amber-100"
        >
          Close
        </button>
      </div>

      {/* Bartender Role Toggle */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-200/15 bg-stone-900/90 px-3 py-2 text-xs">
        <span>
          Bartender:{" "}
          <strong className="text-amber-300">
            {bartender ? bartender.playerName : "Nobody on duty (self-serve)"}
          </strong>
        </span>
        <button
          type="button"
          onClick={toggleBartender}
          className="cursor-pointer rounded-lg bg-amber-500/20 px-2.5 py-1 font-medium text-amber-200 hover:bg-amber-500/30"
        >
          {isBartender ? "Step Down" : "Work the Counter"}
        </button>
      </div>

      {/* Menu */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {MENU.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => placeOrder(entry.id)}
            className="cursor-pointer rounded-xl border border-amber-200/15 bg-stone-900/80 p-2.5 text-left transition hover:border-amber-400/50 hover:bg-stone-800/90"
          >
            <div className="text-xs font-semibold text-amber-100">
              {entry.id}
            </div>
            <div className="mt-0.5 text-[11px] text-stone-400">
              {entry.description}
            </div>
          </button>
        ))}
      </div>

      {/* Live Order Queue (visible when orders exist) */}
      {orders.length > 0 && (
        <div className="mt-3 border-t border-amber-200/10 pt-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Active Orders ({orders.length})
          </p>
          <div className="flex flex-col gap-1.5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs"
              >
                <span>
                  <strong className="text-amber-200">{order.guestName}</strong>{" "}
                  ordered {order.item}
                </span>
                {isBartender && (
                  <button
                    type="button"
                    onClick={() => serveOrder(order)}
                    className="cursor-pointer rounded-md bg-emerald-500 px-2 py-0.5 text-[11px] font-semibold text-stone-950 hover:bg-emerald-400"
                  >
                    Serve
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default defineInteractable({
  slug: "bar-counter",
  roomSlug: "tavern",
  title: "Tavern Bar",
  promptLabel: "Order or work the bar",
  position: [1.8, 0, -4.4],
  interactionRadius: 3.4,
  Component: BarCounterMesh,
  Overlay: BarCounterOverlay,
});
