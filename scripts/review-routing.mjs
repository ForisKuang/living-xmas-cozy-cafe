// This filter only decides whom to notify. Autoapprover evaluates the full policy.
export function automaticCandidate(pr, files, requirePatch = true) {
  if (pr.user.type !== "User" || !files.length || files.length !== pr.changed_files) return false;
  if (files.some(f => f.previous_filename || (requirePatch && !f.patch))) return false;
  return files.every(f =>
    f.status === "added" && /^docs\/architecture\/[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(f.filename)
  ) || files.every(f =>
    ["added", "modified"].includes(f.status) &&
    /^src\/content\/(rooms|interactables)\/[a-z0-9-]{2,48}\//.test(f.filename) &&
    !/\/(APPROVAL_POLICY|REVIEW|AGENTS|CLAUDE)\.md$/i.test(f.filename)
  );
}

async function ordinaryFiles(github, repo, pr, files) {
  // listFiles omits Git modes; a symlink can have a text patch.
  const { data } = await github.rest.git.getTree({
    ...repo, tree_sha: pr.head.sha, recursive: "1",
  });
  if (data.truncated) return false;
  const paths = new Set(data.tree.filter(entry => entry.mode === "100644").map(entry => entry.path));
  return files.every(file => paths.has(file.filename));
}

function logins(value) {
  return new Set((value ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean));
}

export async function route(github, repo, run, maintainers, core, machineAccounts) {
  const machines = logins(machineAccounts);
  if (run.event !== "pull_request" || run.conclusion !== "success" || !run.head_repository) return;
  const { pulls, repos } = github.rest;
  const list = (method, params) => github.paginate(method, { ...repo, ...params, per_page: 100 });
  if (!run.pull_requests?.length) {
    core.warning("No verified CI base (common on forks); check review routing manually.");
    return;
  }
  const matches = pr =>
    pr.state === "open" && !pr.draft && pr.base.ref === "main" &&
    pr.head.sha === run.head_sha && pr.head.ref === run.head_branch &&
    pr.head.repo?.id === run.head_repository.id;

  for (const summary of run.pull_requests) {
    if (summary.base?.ref !== "main" || summary.head?.sha !== run.head_sha) continue;
    const params = { pull_number: summary.number };
    const { data: pr } = await pulls.get({ ...repo, ...params });
    if (!matches(pr)) continue;
    const files = await list(pulls.listFiles, params);
    const machine = machines.has(pr.user.login.toLowerCase());
    if (!machine && automaticCandidate(pr, files) &&
        await ordinaryFiles(github, repo, pr, files)) {
      core.info("Automatic review candidate; eligibility is not approval.");
      continue;
    }

    const owner = repo.owner.toLowerCase();
    const pool = logins(maintainers);
    const collaborators = await list(repos.listCollaborators, { affiliation: "all" });
    const writers = collaborators.filter(user =>
      user.type === "User" && user.permissions?.push && user.id !== pr.user.id &&
      user.login.toLowerCase() !== pr.user.login.toLowerCase() &&
      !machines.has(user.login.toLowerCase())
    );
    const eligible = new Set(writers.map(user => user.login.toLowerCase()));
    const reviews = await list(pulls.listReviews, params);
    if (reviews.some(r => r.commit_id === pr.head.sha &&
        ["APPROVED", "CHANGES_REQUESTED"].includes(r.state) &&
        writers.some(user => user.id === r.user?.id))) continue;

    // Listing the owner opts into fallback, never into ordinary rotation.
    const primary = [...pool].find(login => login !== owner && eligible.has(login));
    const definiteHold = machine || pr.user.type === "Bot" ||
      (files.length > 0 && files.length === pr.changed_files && !automaticCandidate(pr, files, false));
    const ownerOnly = pool.has(owner) && eligible.has(owner) && eligible.size === 1 &&
      collaborators.every(user => typeof user.permissions?.push === "boolean");
    const reviewer = primary ?? (ownerOnly && definiteHold ? owner : undefined);
    if (!reviewer) {
      core.warning(`PR #${pr.number}: configure an independent human with write access in REVIEW_MAINTAINERS.`);
      continue;
    }

    const { data: current } = await pulls.get({ ...repo, ...params });
    if (!matches(current) || current.base.sha !== pr.base.sha) continue;
    if (reviewer === owner && (current.requested_reviewers.length || current.requested_teams?.length)) continue;
    if (current.requested_reviewers.some(user => eligible.has(user.login.toLowerCase()))) continue;
    await pulls.requestReviewers({ ...repo, ...params, reviewers: [reviewer] });
  }
}
