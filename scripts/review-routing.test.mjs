import assert from "node:assert/strict";
import test from "node:test";
import { automaticCandidate, route } from "./review-routing.mjs";

const run = {
  event: "pull_request", conclusion: "success", head_sha: "head",
  pull_requests: [{ number: 1, base: { ref: "main" }, head: { sha: "head" } }],
  head_branch: "feature", head_repository: { id: 10 },
};
const pr = {
  number: 1, state: "open", draft: false, changed_files: 1,
  user: { type: "User", login: "Author" }, requested_reviewers: [],
  head: { sha: "head", ref: "feature", repo: { id: 10 } },
  base: { ref: "main", sha: "base" },
};
const note = { patch: "+text", filename: "docs/architecture/scoping-refactor.md", status: "added" };
const room = { patch: "+text", filename: "src/content/rooms/cafe/index.tsx", status: "modified" };
const bot = { type: "Bot", login: "devin-ai-integration[bot]" };

test("only unmixed human candidates go to Autoapprover", () => {
  for (const file of [note, room]) assert.ok(automaticCandidate(pr, [file]));
  for (const files of [
    [], [{ ...note, patch: undefined }], [room, note], [room, { filename: "party/room.ts", status: "modified" }],
    [{ ...note, status: "modified" }], [{ ...room, status: "removed" }],
    [{ ...room, previous_filename: "scripts/check.mjs" }],
    [{ ...room, filename: "src/content/rooms/cafe/APPROVAL_POLICY.md" }],
  ]) assert.equal(automaticCandidate({ ...pr, changed_files: files.length }, files), false);
  assert.equal(automaticCandidate({ ...pr, changed_files: 2 }, [room]), false);
  assert.equal(automaticCandidate({ ...pr, user: bot }, [note]), false);
});

async function simulate({ writers = ["staff", "service", "eambutu"], mode = "100644", machines, change = {}, event = {}, current = {}, reviews = [],
  file = "src/core/EmoteBar.tsx", pool = "AUTHOR,reader,bot,staff" } = {}) {
  const requests = [];
  const warnings = [];
  const pulls = {
    listReviews: reviews,
    listFiles: [{ filename: file, status: "added", patch: "+text" }],
    get: async () => ({ data: { ...pr, ...change, ...current } }),
    requestReviewers: async args => requests.push(args.reviewers),
  };
  const repos = {
    listCollaborators: [
      ...writers.map((login, index) => ({
        login, id: index + 2, type: "User", permissions: { push: true },
      })),
      { login: "reader", type: "User", permissions: { push: false } },
      { login: "bot", type: "Bot", permissions: { push: true } },
    ],
  };
  const git = { getTree: async () => ({ data: { tree: [{ path: file, mode }] } }) };
  await route({ rest: { pulls, repos, git }, paginate: async rows => rows }, { owner: "eambutu" },
    { ...run, ...event }, pool, { warning: msg => warnings.push(msg), info() {} }, machines);
  return { requests, warnings };
}

test("routes protected changes and integration-authored notes to a human writer", async () => {
  for (const file of ["src/core/EmoteBar.tsx", ".github/workflows/merge-train.yml", note.filename]) {
    const change = file === note.filename ? { user: bot } : {};
    assert.deepEqual((await simulate({ file, change, pool: "reader,bot,staff" })).requests, [["staff"]]);
  }
  assert.deepEqual((await simulate({ file: note.filename, mode: "120000" })).requests, [["staff"]]);
  const machine = await simulate({ file: note.filename, machines: "Author,Service", pool: "service,staff" });
  assert.deepEqual(machine.requests, [["staff"]]);
  const result = await simulate({ pool: "author,reader,bot" });
  assert.equal(result.warnings.length, 1);
  assert.deepEqual(result.requests, []);
  assert.equal((await simulate({ pool: "" })).warnings.length, 1);
});

test("skips stacks, drafts, mismatched sources, stale heads and duplicate requests", async () => {
  const review = { user: { id: 2 }, state: "APPROVED", commit_id: "head" };
  for (const args of [
    { change: { base: { ref: "stack" } } }, { change: { draft: true } },
    { event: { pull_requests: [] } },
    { event: { pull_requests: [{ ...run.pull_requests[0], base: { ref: "stack" } }] } },
    { event: { head_repository: { id: 11 } } }, { event: { conclusion: "failure" } },
    { current: { head: { ...pr.head, sha: "new" } } }, { reviews: [review] },
    { current: { requested_reviewers: [{ login: "Staff" }] } }, { file: note.filename },
  ]) assert.deepEqual((await simulate(args)).requests, []);
  assert.deepEqual((await simulate({ reviews: [{ ...review, commit_id: "old" }] })).requests, [["staff"]]);
});

test("owner must opt in and be the only possible independent writer", async () => {
  const fallback = { writers: ["eambutu"], pool: "Eambutu,staff" };
  assert.deepEqual((await simulate(fallback)).requests, [["eambutu"]]);
  assert.deepEqual((await simulate({ ...fallback, file: note.filename, mode: "120000" })).requests, [["eambutu"]]);
  assert.deepEqual((await simulate({ pool: fallback.pool })).requests, [["staff"]]);
  for (const override of [
    { file: note.filename, mode: "unknown" }, { pool: "" }, { file: note.filename }, { change: { user: { type: "User", login: "Eambutu" } } },
    { writers: ["eambutu", "other"] }, { current: { requested_teams: [{ slug: "team" }] } },
    { current: { requested_reviewers: [{ login: "other" }] } },
    { reviews: [{ user: { id: 2 }, state: "APPROVED", commit_id: "head" }] },
  ]) assert.deepEqual((await simulate({ ...fallback, ...override })).requests, []);
});
