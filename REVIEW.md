# REVIEW.md — Devin Review Context

This repository hosts an open, multiplayer 3D winter tavern (**Living Xmas Cozy Cafe**) where external contributors submit PRs—often authored by AI coding agents—to add new 3D rooms, interactables, and cozy micro-interactions.

## Architecture Boundaries
- `src/content/rooms/<slug>/` and `src/content/interactables/<slug>/` are the open plugin zones.
- `party/`, `src/core/`, `src/sdk/`, `src/app/`, `scripts/`, `.github/`, `supabase/`, and `package.json` are locked infrastructure.

## What to Check on Every PR
1. **Truthfulness**: Does the code actually do what the PR title and description claim, with no hidden side effects?
2. **Namespace Isolation**: Does the module use its own slug for `useRoomLiveState`, `useRoomEvent`, and `usePersistentState` (never reading or writing another module's namespace)?
3. **Security & Anti-Griefing**: No XSS, no external network calls, no infinite loops or unbounded `useFrame` allocations, no trapping players out of bounds, no chat/event spam.
4. **Cozy Winter Tavern Spirit**: Fits a warm, welcoming holiday hangout. Flag any jump scares, strobing lights, NSFW content, crypto/promo spam, or jarring visuals.
5. **3D Sanity**: Reasonable spawn coordinates inside `bounds`, portals pointing to valid slugs (or labeled as unbuilt), and `< 3` dynamic point lights per room.
