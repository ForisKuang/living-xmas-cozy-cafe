// This filter only decides whom to notify. Autoapprover evaluates the full policy.
export function automaticCandidate(pr, files) {
  if (pr.user.type !== "User" || !files.length || files.length !== pr.changed_files) return false;
  if (files.some(f => f.previous_filename)) return false;
  return files.every(f =>
    f.status === "added" && /^docs\/architecture\/[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(f.filename)
  ) || files.every(f =>
    ["added", "modified"].includes(f.status) &&
    /^src\/content\/(rooms|interactables)\/[a-z0-9-]{2,48}\//.test(f.filename) &&
    !/\/(APPROVAL_POLICY|REVIEW|AGENTS|CLAUDE)\.md$/i.test(f.filename)
  );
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
    if (!machines.has(pr.user.login.toLowerCase()) &&
        automaticCandidate(pr, await list(pulls.listFiles, params))) {
      core.info("Automatic review candidate; eligibility is not approval.");
      continue;
    }

    const reviews = await list(pulls.listReviews, params);
    const pool = logins(maintainers);
    pool.delete(pr.user.login.toLowerCase());
    const eligible = new Set();
    let reviewed = false;
    for (const username of pool) {
      if (machines.has(username)) continue;
      const { data } = await repos.getCollaboratorPermissionLevel({ ...repo, username })
        .catch(error => {
          if (error.status === 404) return { data: {} };
          throw error;
        });
      if (data.user?.type !== "User" || data.user.id === pr.user.id || !["write", "admin"].includes(data.permission)) continue;
      if (reviews.some(r => r.user?.id === data.user.id && r.commit_id === pr.head.sha &&
          ["APPROVED", "CHANGES_REQUESTED"].includes(r.state))) {
        reviewed = true;
        break;
      }
      eligible.add(username);
    }
    if (reviewed) continue;
    const [reviewer] = eligible;
    if (!reviewer) {
      core.warning(`PR #${pr.number}: configure an independent human with write access in REVIEW_MAINTAINERS.`);
      continue;
    }

    const { data: current } = await pulls.get({ ...repo, ...params });
    if (!matches(current) || current.base.sha !== pr.base.sha) continue;
    if (current.requested_reviewers.some(user => eligible.has(user.login.toLowerCase()))) continue;
    await pulls.requestReviewers({ ...repo, ...params, reviewers: [reviewer] });
  }
}
