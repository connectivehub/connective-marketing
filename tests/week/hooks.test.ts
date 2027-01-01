// A hook test is two videos that differ only in how they open. These check that a week holds
// them to that, and that the past posts give back an honest winner.

import { describe, expect, it } from "vitest";
import { readWeek } from "../../lib/week/files.ts";
import { hookResults, showHooks } from "../../lib/week/hooks.ts";
import type { PastRow } from "../../lib/week/past.ts";
import type { HookVariant, Week } from "../../lib/week/types.ts";
import { makeWeek } from "./helpers.ts";

const hook = (variant: "a" | "b", change: Partial<HookVariant> = {}): HookVariant => ({
  test: "h001",
  variant,
  kind: variant === "a" ? "owner question" : "known name",
  line: variant === "a" ? "You pay for AI every month." : "A shop everyone knows did this.",
  ...change,
});

function pair(change: (week: Week) => void = () => {}): () => unknown {
  const folder = makeWeek((week) => {
    const [one, two] = week.pieces as [Week["pieces"][number], Week["pieces"][number]];
    one.channel = two.channel = "tiktok";
    two.time = one.time;
    one.hook = hook("a");
    two.hook = hook("b");
    change(week);
  });
  return () => readWeek(folder);
}

describe("a week with a hook test", () => {
  it("takes two sides on one channel at one time of day", () => {
    expect(pair()).not.toThrow();
  });

  it.each<[string, (week: Week) => void]>([
    ['one "a" and one "b"', (week) => delete week.pieces[1]!.hook],
    ["same channel", (week) => void (week.pieces[1]!.channel = "instagram")],
    ["same time of day", (week) => void (week.pieces[1]!.time = "20:00")],
    ["first lines are the same", (week) => void (week.pieces[1]!.hook!.line = week.pieces[0]!.hook!.line)],
    ["captions are the same", (week) => void (week.pieces[1]!.text = week.pieces[0]!.text)],
    ["a kind and its line", (week) => void (week.pieces[1]!.hook!.kind = "")],
  ])("refuses without %s", (reason, change) => {
    expect(pair(change)).toThrow(reason);
  });
});

const row = (test: string, variant: "a" | "b", reach: number, avgWatch: number): PastRow => ({
  id: `w/${test}-${variant}`,
  channel: "tiktok",
  date: "2027-01-12",
  point: "a point",
  state: "posted",
  hook: hook(variant, { test }),
  results: { reach, avg_watch: avgWatch, seconds: 30 },
});

describe("hook results", () => {
  it("gives a pair to the side that held people a tenth longer, and counts it for its kind", () => {
    const past = ["h001", "h002", "h003"].flatMap((test) => [row(test, "a", 300, 6), row(test, "b", 280, 9)]);
    const { pairs, tallies } = hookResults(past);

    expect(pairs.map(({ winner }) => winner)).toEqual(["b", "b", "b"]);
    expect(tallies).toEqual([{ kind: "known name", against: "owner question", wins: 3, losses: 0, verdict: "take up" }]);
    expect(showHooks({ pairs, tallies })).toContain("h001 on tiktok: b won");
  });

  it("calls nothing when too few saw it, when it's close, or when a number is missing", () => {
    const missing = row("h003", "b", 300, 6);
    delete missing.results!.avg_watch;
    const { pairs, tallies } = hookResults([
      row("h001", "a", 99, 6), row("h001", "b", 500, 20),
      row("h002", "a", 300, 10), row("h002", "b", 300, 10.5),
      row("h003", "a", 300, 6), missing,
      row("h004", "a", 300, 6),
    ]);

    expect(pairs.map(({ test, winner, why }) => [test, winner, why])).toEqual([
      ["h001", null, "under 100 reached on one side"],
      ["h002", null, "too close to call"],
      ["h003", null, "numbers missing"],
    ]);
    expect(tallies[0]).toMatchObject({ wins: 0, losses: 0, verdict: "keep testing" });
  });

  it("says so when no test has both sides", () => {
    expect(showHooks(hookResults([]))).toBe("No hook test has both sides posted yet.");
  });
});
