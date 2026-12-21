import { ping } from "./ping";

export type JobResult = { job: string; ok: true; at: string };

// Jobs that are built. A route and its test call these same functions.
const implemented: Record<string, () => Promise<JobResult>> = {
  ping,
};

// Jobs SPEC.md schedules that are not built yet. Their routes answer 501 once authorized.
const planned = new Set([
  "capture-sources",
  "news-sweep",
  "mine-takes",
  "judge-week",
  "stats-pull",
  "weekly-report",
]);

export type JobLookup =
  | { kind: "implemented"; run: () => Promise<JobResult> }
  | { kind: "planned" }
  | { kind: "unknown" };

export function lookupJob(name: string): JobLookup {
  if (Object.hasOwn(implemented, name)) return { kind: "implemented", run: implemented[name] };
  if (planned.has(name)) return { kind: "planned" };
  return { kind: "unknown" };
}
