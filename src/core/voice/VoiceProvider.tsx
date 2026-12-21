"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ServerMessage } from "../../../party/protocol";
import { useNotifications } from "../features/notifications/NotificationsProvider";
import { usePresence } from "../features/presence/PresenceProvider";
import { useRoomTransport } from "../transport/RoomTransportContext";
import { useProximityVoice, type ProximityVoiceState } from "./useProximityVoice";

export interface VoiceContextValue extends ProximityVoiceState {
  soundMuted: boolean;
  peerStates: Record<string, { enabled: boolean; speaking: boolean }>;
  isPeerSpeaking: (peerId: string) => boolean;
}

const VoiceContext = createContext<VoiceContextValue | null>(null);

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const { activeRoom, connected, send, subscribeMessage } = useRoomTransport();
  const { selfId, selfPlayer, players } = usePresence();
  const { soundMuted } = useNotifications();
  const [peerStates, setPeerStates] = useState<Record<string, { enabled: boolean; speaking: boolean }>>({});

  useEffect(() => {
    setPeerStates({});
    const unsubState = subscribeMessage("voice_state", (msg) => {
      setPeerStates((prev) => ({
        ...prev,
        [msg.id]: { enabled: msg.enabled, speaking: msg.speaking },
      }));
    });
    const unsubLeft = subscribeMessage("player_left", (msg) => {
      setPeerStates((prev) => {
        if (!(msg.id in prev)) return prev;
        const next = { ...prev };
        delete next[msg.id];
        return next;
      });
    });
    return () => {
      unsubState();
      unsubLeft();
    };
  }, [activeRoom.slug, subscribeMessage]);

  const playersWithVoice = useMemo(() => {
    const merged: typeof players = {};
    for (const [id, p] of Object.entries(players)) {
      const live = peerStates[id];
      merged[id] = live ? { ...p, voiceEnabled: live.enabled, voiceSpeaking: live.speaking } : p;
    }
    return merged;
  }, [peerStates, players]);

  const subscribeSignal = useCallback(
    (handler: (from: string, signal: Extract<ServerMessage, { type: "voice_signal" }>["signal"]) => void) =>
      subscribeMessage("voice_signal", (msg) => handler(msg.from, msg.signal)),
    [subscribeMessage],
  );

  const voice = useProximityVoice({
    roomSlug: activeRoom.slug,
    selfId,
    selfPlayer,
    players: playersWithVoice,
    connected,
    globalSoundMuted: soundMuted,
    sendMessage: send,
    subscribeSignal,
  });

  const isPeerSpeaking = useCallback(
    (peerId: string) => {
      const live = peerStates[peerId];
      const peer = players[peerId];
      const enabled = live ? live.enabled : Boolean(peer?.voiceEnabled);
      const speaking = live ? live.speaking : Boolean(peer?.voiceSpeaking);
      return enabled && speaking && !voice.isPeerMuted(peerId);
    },
    [peerStates, players, voice],
  );

  const value = useMemo<VoiceContextValue>(
    () => ({ ...voice, soundMuted, peerStates, isPeerSpeaking }),
    [voice, soundMuted, peerStates, isPeerSpeaking],
  );

  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>;
}

export function useVoice(): VoiceContextValue {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used inside VoiceProvider");
  return ctx;
}
