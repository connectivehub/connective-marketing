// Intent: the W3A-2 brief, tests: malformed input handling and unknown rubric. Drafts reach
// the grader as untrusted JSON from remote workers.

import { describe, expect, it } from "vitest";
import { GRADE_INPUT_SCHEMA, parseGradeInput } from "../../lib/grade/input.ts";
import { callTool, contextFromEnv } from "../../mcp/grade-content/tools.ts";

const VALID = { text: "Pay on time.", platform: "x", identity: "leon" };

describe("a draft that does not match the schema is refused", () => {
  it.each<[string, unknown, string]>([
    ["not an object", "Pay on time.", "input must be a JSON object"],
    ["an array", [VALID], "input must be a JSON object"],
    ["no text", { platform: "x", identity: "leon" }, "missing required field(s): text"],
    ["empty text", { ...VALID, text: "  \n" }, "text is empty"],
    ["text that is not a string", { ...VALID, text: 7 }, "text must be a string"],
    ["text past the limit", { ...VALID, text: "a".repeat(100_001) }, "text is over 100000 characters"],
    ["an unknown platform", { ...VALID, platform: "tiktok" }, "platform must be one of"],
    ["an unknown identity", { ...VALID, identity: "cfo" }, "identity must be one of"],
    ["a misspelled field", { ...VALID, post_date: "2026-12-22" }, "unknown field(s): post_date"],
    ["a date that does not exist", { ...VALID, postDate: "2026-02-30" }, "postDate must be a real date"],
    ["history without text", { ...VALID, history: [{ url: "https://x.com/a" }] }, "history[0].text is required"],
    ["a link that is not a URL", { ...VALID, links: ["see the notice"] }, "links[0] must be an http or https URL"],
    ["layer2 as a string", { ...VALID, layer2: "yes" }, "layer2 must be true or false"],
    ["isDivisive as a string", { ...VALID, isDivisive: "yes" }, "isDivisive must be true or false"],
  ])("%s", (_, value, message) => {
    expect(() => parseGradeInput(value)).toThrow(message);
  });

  it("keeps the draft's words out of the error", () => {
    const attempt = () => parseGradeInput({ ...VALID, platform: "Zephyr Holdings" });

    expect(attempt).toThrow("platform must be one of");
    expect(attempt).not.toThrow("Zephyr");
  });

  it("takes the declared policy and divisive flags as booleans", () => {
    const parsed = parseGradeInput({ ...VALID, isPolicyPost: true, isDivisive: true });

    expect(parsed).toEqual({
      text: "Pay on time.",
      platform: "x",
      identity: "leon",
      isPolicyPost: true,
      isDivisive: true,
    });
  });

  it("advertises isDivisive to MCP clients", () => {
    expect(GRADE_INPUT_SCHEMA.properties.isDivisive.type).toBe("boolean");
  });

  it("takes a whole HistoryPost record as history", () => {
    const post = { id: "p1", text: "Old post.", url: "https://x.com/a", identity: "leon", source: "published" };

    expect(parseGradeInput({ ...VALID, history: [post] }).history).toEqual([
      { id: "p1", text: "Old post.", url: "https://x.com/a" },
    ]);
  });
});

describe("tool errors", () => {
  const context = contextFromEnv({});

  it("reports an unknown rubric by its own code", async () => {
    const outcome = await callTool("grade_content", { ...VALID, rubric: "tk-ong-pilot-9" }, context);

    expect(outcome.isError).toBe(true);
    expect(outcome.payload).toMatchObject({ error: { code: "unknown_rubric" } });
  });

  it("grades the valid items of a mixed batch and keeps their order", async () => {
    const outcome = await callTool("grade_batch", { items: [VALID, { text: "" }, VALID] }, context);
    const results = outcome.payload.results as Record<string, unknown>[];

    expect(outcome.isError).toBe(false);
    expect(results.map((result) => Object.keys(result)[0])).toEqual(["rubric", "error", "rubric"]);
  });

  it.each<[string, unknown]>([
    ["no items", {}],
    ["an empty list", { items: [] }],
    ["more than 200 items", { items: Array.from({ length: 201 }, () => VALID) }],
  ])("refuses a batch with %s", async (_, args) => {
    const outcome = await callTool("grade_batch", args, context);

    expect(outcome).toMatchObject({ isError: true, payload: { error: { code: "invalid_input" } } });
  });

  it("lists the rubrics with their versions", async () => {
    const outcome = await callTool("list_rubrics", {}, context);

    expect(outcome.payload.rubrics).toMatchObject([
      { name: "default", version: "1.0.0" },
      { name: "tk-ong-pilot-1", version: "1.0.0" },
    ]);
  });
});
