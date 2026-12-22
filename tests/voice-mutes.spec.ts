import { expect, test, type WebSocketRoute } from "@playwright/test";
import type { PlayerState, ServerMessage, WorldEvent, WorldGuest } from "../party/protocol";
import {
  VOICE_MUTES_STORAGE_KEY,
  isVoiceMuted,
  toggleVoiceMute,
  voiceMuteKey,
} from "../src/core/features/voice/proximityVoice";

test("voice mute keys prefer the durable visitorId and unmute every saved form", () => {
  expect(voiceMuteKey("conn-1", "v-jun")).toBe("v-jun");
  expect(voiceMuteKey("conn-1", undefined)).toBe("conn-1");
  expect(voiceMuteKey("conn-1", "  ")).toBe("conn-1");
  expect(voiceMuteKey(" ", null)).toBeNull();

  // Muting saves the visitorId, so a new connection id for the same guest stays muted.
  const muted = toggleVoiceMute([], "conn-1", "v-jun");
  expect(muted).toEqual(["v-jun"]);
  expect(isVoiceMuted(new Set(muted), "conn-2", "v-jun")).toBe(true);
  expect(isVoiceMuted(new Set(muted), "conn-2", "v-kai")).toBe(false);

  // Older connection-id entries still count, and unmuting clears both forms.
  const legacy = ["conn-1", "v-other"];
  expect(isVoiceMuted(new Set(legacy), "conn-1", "v-jun")).toBe(true);
  expect(toggleVoiceMute(legacy, "conn-1", "v-jun")).toEqual(["v-other"]);
  expect(toggleVoiceMute(["v-jun", "conn-1"], "conn-1", "v-jun")).toEqual([]);

  // Guests without a visitorId fall back to the connection id.
  expect(toggleVoiceMute([], "conn-9")).toEqual(["conn-9"]);
  expect(toggleVoiceMute(["conn-9"], "conn-9")).toEqual([]);
});

test("a voice mute keeps holding after the muted guest reconnects with a new id", async ({ page }) => {
  test.setTimeout(90_000);
  const self: PlayerState = {
    id: "self-1", visitorId: "v-maple", name: "Maple", color: "#387779", hatColor: "#97435a",
    position: [0, 0, 0], rotationY: 0, heldItem: null, role: null, joinedAt: 1,
  };
  const jun = (id: string): PlayerState => ({
    id, visitorId: "v-jun", name: "Jun", color: "#b13d35", hatColor: "#ddaa58",
    position: [1.5, 0, 0], rotationY: 0, heldItem: null, role: null, joinedAt: 2,
    voiceEnabled: true, voiceSpeaking: false,
  });
  const guest = (id: string, playerId: string, player: PlayerState): WorldGuest => ({
    id, playerId, roomSlug: "tavern", visitorId: player.visitorId, name: player.name,
    color: player.color, hatColor: player.hatColor,
  });

  let room: WebSocketRoute | undefined;
  let world: WebSocketRoute | undefined;
  await page.routeWebSocket("**/parties/cozy-room-server/**", (socket) => {
    room = socket;
    socket.onMessage((raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "join") return;
      socket.send(JSON.stringify({
        type: "welcome", selfId: self.id, players: { [self.id]: self, "jun-1": jun("jun-1") }, recentChat: [], roomState: {},
      } satisfies ServerMessage));
      socket.send(JSON.stringify({
        type: "presence", roomSlug: "tavern", playerId: self.id, token: "00000000-0000-4000-8000-000000000001",
      } satisfies ServerMessage));
    });
  });
  await page.routeWebSocket("**/parties/world-server/**", (socket) => {
    world = socket;
    socket.onMessage((raw) => {
      if ((JSON.parse(String(raw)) as { type?: string }).type !== "presence") return;
      socket.send(JSON.stringify({
        type: "directory", selfId: "w-maple",
        guests: [guest("w-maple", self.id, self), guest("w-jun-1", "jun-1", jun("jun-1"))],
      } satisfies WorldEvent));
    });
  });
  const sendRoom = (message: ServerMessage) => room!.send(JSON.stringify(message));
  const sendWorld = (message: WorldEvent) => world!.send(JSON.stringify(message));

  await page.goto("/?room=tavern&name=Maple", { waitUntil: "domcontentloaded" });
  await expect.poll(() => Boolean(room && world), { timeout: 45_000 }).toBe(true);

  const nametag = page.locator("[data-guest-nametag]").filter({ hasText: "Jun" });
  await expect(nametag.getByRole("img", { name: "On voice" })).toBeVisible({ timeout: 30_000 });

  await test.step("mute Jun from Participants", async () => {
    await page.getByRole("button", { name: /Participants/ }).click();
    await page.getByRole("button", { name: "Mute voice", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unmute voice", exact: true })).toBeVisible();
    const stored = await page.evaluate(key => localStorage.getItem(key), VOICE_MUTES_STORAGE_KEY);
    expect(JSON.parse(stored ?? "[]")).toEqual(["v-jun"]);
    await expect(nametag.getByRole("img", { name: "Voice muted" })).toBeVisible();
  });

  await test.step("Jun reloads and comes back under a new connection id", async () => {
    sendRoom({ type: "player_left", id: "jun-1" });
    sendWorld({ type: "left", id: "w-jun-1" });
    await expect(nametag).toHaveCount(0);
    sendRoom({ type: "player_joined", player: jun("jun-2") });
    sendWorld({ type: "present", guest: guest("w-jun-2", "jun-2", jun("jun-2")) });
    await expect(nametag.getByRole("img", { name: "Voice muted" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Unmute voice", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mute voice", exact: true })).toHaveCount(0);
  });

  await test.step("unmuting clears the mute for the new connection too", async () => {
    await page.getByRole("button", { name: "Unmute voice", exact: true }).click();
    await expect(page.getByRole("button", { name: "Mute voice", exact: true })).toBeVisible();
    const stored = await page.evaluate(key => localStorage.getItem(key), VOICE_MUTES_STORAGE_KEY);
    expect(JSON.parse(stored ?? "[]")).toEqual([]);
    await expect(nametag.getByRole("img", { name: "On voice" })).toBeVisible();
  });
});
