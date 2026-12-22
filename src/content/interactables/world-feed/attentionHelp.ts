// Plain-language next steps for the reasons attentionItems() gives, so a
// visitor can tell who an item is waiting on and whether they need to act.

export type AttentionOwner = "Maintainer" | "Requester" | "Builder" | "Factory";

export interface AttentionHelp {
  owner: AttentionOwner;
  next: string;
}

const rules: { match: RegExp; help: (m: RegExpMatchArray) => AttentionHelp }[] = [
  {
    match: /^Awaiting triage$/i,
    help: () => ({ owner: "Maintainer", next: "A maintainer decides whether to build it. Nothing for visitors to do." }),
  },
  {
    match: /^Waiting for #(\d+)$/i,
    help: m => ({ owner: "Factory", next: `Starts once #${m[1]} ships. Nothing for visitors to do.` }),
  },
  {
    match: /^Verify #(\d+) \(outside this feed\)$/i,
    help: m => ({ owner: "Maintainer", next: `A maintainer checks whether #${m[1]} is done before this starts.` }),
  },
  {
    match: /^Dependency #(\d+) was declined$/i,
    help: m => ({ owner: "Maintainer", next: `#${m[1]} was turned down, so a maintainer rescopes or closes this.` }),
  },
  {
    match: /^(?:PR #\d+ )?needs input$/i,
    help: () => ({ owner: "Requester", next: "A question is waiting on GitHub. If you suggested this, open it and reply." }),
  },
  {
    match: /^Review public question$/i,
    help: () => ({ owner: "Requester", next: "The latest note asks something. If you suggested this, open it and answer." }),
  },
  {
    match: /^(?:Marked blocked|PR #\d+ marked blocked)$/i,
    help: () => ({ owner: "Maintainer", next: "Paused on purpose until a maintainer unblocks it." }),
  },
  {
    match: /^(?:On hold|Triage on hold|PR #\d+ on hold)$/i,
    help: () => ({ owner: "Maintainer", next: "Paused until a maintainer lifts the hold." }),
  },
  {
    match: /^(?:Resolve conflicts|Fix checks) on PR #(\d+)$/i,
    help: m => ({ owner: "Builder", next: `The builder updates PR #${m[1]}. Nothing for visitors to do.` }),
  },
  {
    match: /^Review regression alert on PR #(\d+)$/i,
    help: m => ({ owner: "Maintainer", next: `A maintainer checks whether PR #${m[1]} broke something.` }),
  },
  {
    match: /^Queued/i,
    help: () => ({ owner: "Builder", next: "Accepted and waiting for a builder to pick it up." }),
  },
];

export function attentionHelp(reason: string): AttentionHelp | undefined {
  for (const rule of rules) {
    const m = reason.trim().match(rule.match);
    if (m) return rule.help(m);
  }
}

/** One line per distinct owner, keeping the order reasons were given. */
export function attentionSteps(reasons: readonly string[]): AttentionHelp[] {
  const steps: AttentionHelp[] = [];
  for (const reason of reasons) {
    const help = attentionHelp(reason);
    if (help && !steps.some(step => step.owner === help.owner && step.next === help.next)) steps.push(help);
  }
  return steps;
}

export const ownerLabel: Record<AttentionOwner, string> = {
  Maintainer: "Waiting on a maintainer",
  Requester: "Waiting on whoever suggested it",
  Builder: "Waiting on the builder",
  Factory: "Waiting on other work",
};
