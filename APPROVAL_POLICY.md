# APPROVAL_POLICY.md — Devin Review Autoapprover Policy

## Safe to Auto-Approve
A pull request may be approved automatically ONLY when **all** of the following hold:
1. Every changed file is inside `src/content/rooms/**` or `src/content/interactables/**`.
2. No dependencies (`package.json`, `pnpm-lock.yaml`), workflows (`.github/**`), core engine (`src/core/**`, `src/sdk/**`, `src/app/**`), or PartyKit server (`party/**`) files are modified.
3. All CI guardrails pass (`typecheck`, `lint`, `build`, and Playwright WebGL smoke test).
4. The module uses only `@sdk`, `react`, `three`, `@react-three/fiber`, and `@react-three/drei`, and writes only to its own state/event namespace matching its folder slug.
5. The change is truthful to its PR description, free of security/griefing bugs, and fits the cozy, welcoming winter tavern spirit (no jump scares, strobing, NSFW, spam, or ads).

## Require Human Maintainer Review
Do **not** auto-approve if:
- Any file outside `src/content/**` is modified.
- There is any ambiguity about security, performance (e.g., unbounded loops/allocations), or appropriateness of the content.
- The PR modifies or deletes an existing contributor's room or interactable without a clear bugfix rationale.
