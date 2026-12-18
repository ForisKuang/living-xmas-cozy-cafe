"use client";

import React from "react";
import { WorldProvider } from "./WorldProvider";
import { WorldCanvas } from "./WorldCanvas";
import { HudOverlay } from "./HudOverlay";

export function TavernApp() {
  return (
    <WorldProvider>
      <main className="relative h-screen w-screen overflow-hidden bg-stone-950">
        <WorldCanvas />
        <HudOverlay />
      </main>
    </WorldProvider>
  );
}
