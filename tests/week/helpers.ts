import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { freeze, readWeek } from "../../lib/week/files.ts";
import { RULE_FUNCTIONS } from "../../lib/week/check.ts";
import { loadRules } from "../../lib/week/rules.ts";
import type { NewPost, Publisher } from "../../lib/week/send.ts";
import type { DramaSpec } from "../../lib/week/drama.ts";
import type { Approval, Channel, Week } from "../../lib/week/types.ts";

export const rules = loadRules(["skills/craft/gates"], RULE_FUNCTIONS);
/** core.json and the few voice and edge rules the tests name, so a new one can't break a test about something else. */
const core = new Set([
  ...(JSON.parse(readFileSync("skills/craft/gates/core.json", "utf8")) as { id: string }[]).map(({ id }) => id),
  "VOI-001", "VOI-002", "EDG-002", "EDG-003", "EDG-004",
]);
export const options = {
  today: "2027-01-04",
  guardrails: { clientBlocklist: ["Acme Trading"] },
  rules: rules.filter((rule) => rule.kind === "code" && core.has(rule.id)),
};

export const dramaExample = (): DramaSpec => JSON.parse(readFileSync("skills/produce/clips/drama-example.json", "utf8")) as DramaSpec;

export const words = {
  first: "One study of software teams found review time went up 91%.\n\nWho checks the work in your company?",
  second: "a wrong quote goes out and you find out months later",
};

export function makeWeek(change: (week: Week) => void = () => {}, texts: Partial<typeof words> = {}): string {
  const folder = mkdtempSync(path.join(tmpdir(), "week-"));
  mkdirSync(path.join(folder, "out"));
  const week: Week = {
    id: "test/w01",
    source: "a chapter",
    pieces: [
      {
        id: "first", channel: "linkedin", purpose: "instigate", point: "Reviewing takes longer when AI writes more", text: "1-first.txt", day: "tue", time: "08:30",
        claims: [{ text: "91%", source: "https://example.com/study", checked_on: "2027-01-02" }],
        video: { kind: "infographic", file: "out/a.mp4", props: { title: "Who checks?" } },
      },
      { id: "second", channel: "x", purpose: "vent", point: "A mistake nobody notices costs more than a crash", text: "2-second.txt", day: "wed", time: "12:00" },
    ],
  };
  change(week);
  writeFileSync(path.join(folder, "1-first.txt"), texts.first ?? words.first);
  writeFileSync(path.join(folder, "2-second.txt"), texts.second ?? words.second);
  writeFileSync(path.join(folder, "out/a.mp4"), "video bytes");
  writeFileSync(path.join(folder, "week.json"), JSON.stringify(week));
  return folder;
}

export function frozen(change?: (week: Week) => void): { folder: string; fingerprint: string } {
  const folder = makeWeek(change);
  const batch = freeze(folder, readWeek(folder));
  writeFileSync(path.join(folder, "batch.json"), JSON.stringify(batch));
  return { folder, fingerprint: batch.fingerprint };
}

export function approve(folder: string, fingerprint: string, change: Partial<Approval> = {}): void {
  const approval: Approval = {
    fingerprint, said: "go", at: "2027-01-04T20:15:00+08:00", dropped: [], sensitive: [], start: "2027-01-11", ...change,
  };
  writeFileSync(path.join(folder, "approval.json"), JSON.stringify(approval));
}

export class StandIn implements Publisher {
  created: NewPost[] = [];
  waiting: Record<string, string[]> = {};
  failOn?: string;
  constructor(private connected: Partial<Record<Channel, string>> = { linkedin: "L", x: "X" }) {}
  async channels() { return this.connected; }
  async scheduled(channelId: string) { return this.waiting[channelId] ?? []; }
  async create(post: NewPost) {
    if (this.failOn !== undefined && post.text.includes(this.failOn)) throw new Error("Buffer answered 500");
    this.created.push(post);
    return `post-${this.created.length}`;
  }
}
