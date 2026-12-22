import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";
import { callTool } from "../../mcp/score-x/tools.ts";

const DRAFT = "Most small shops lose 3 hours a week to invoicing.\n\nWhat would you add?";

describe("the score_post tool", () => {
  it("answers with the score, the parts and the fixes", () => {
    const outcome = callTool("score_post", { text: DRAFT });
    expect(outcome.isError).toBe(false);
    expect(outcome.payload.score).toBeGreaterThan(0);
    expect(Array.isArray(outcome.payload.actions)).toBe(true);
    expect(Array.isArray(outcome.payload.fixes)).toBe(true);
  });

  it("refuses a bad draft with a code, not a crash", () => {
    const outcome = callTool("score_post", {});
    expect(outcome.isError).toBe(true);
    expect((outcome.payload.error as { code: string }).code).toBe("invalid_draft");
  });

  it("says nothing for a tool it does not have", () => {
    const outcome = callTool("nope", {});
    expect(outcome.isError).toBe(true);
    expect((outcome.payload.error as { code: string }).code).toBe("unknown_tool");
  });

  it("gives the weights and their source", () => {
    const outcome = callTool("score_weights", {});
    const payload = outcome.payload as { weights: unknown[]; source: { commit: string; licence: string } };
    expect(payload.weights.length).toBeGreaterThanOrEqual(16);
    expect(payload.source.licence).toBe("Apache-2.0");
    expect(payload.source.commit).toMatch(/^[0-9a-f]{40}$/);
  });
});

describe("the MCP server", () => {
  it("lists both tools over stdio and scores a draft", async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--experimental-strip-types", "mcp/score-x/stdio.ts"],
      cwd: process.cwd(),
      stderr: "ignore",
    });
    const client = new Client({ name: "score-x-test", version: "1.0.0" });
    await client.connect(transport);
    try {
      const tools = await client.listTools();
      expect(tools.tools.map((tool) => tool.name).sort()).toEqual(["score_post", "score_weights"]);
      const result = await client.callTool({ name: "score_post", arguments: { text: DRAFT } });
      const payload = result.structuredContent as { score: number; actions: unknown[] };
      expect(payload.score).toBeGreaterThan(0);
      expect(payload.actions.length).toBeGreaterThan(0);
    } finally {
      await client.close();
    }
  }, 60000);
});

describe("the command line", () => {
  it("scores a draft from a file and exits 0", () => {
    const folder = mkdtempSync(join(tmpdir(), "score-x-cli-"));
    const file = join(folder, "draft.json");
    writeFileSync(file, JSON.stringify({ text: DRAFT }));
    const output = execFileSync(process.execPath, ["--experimental-strip-types", "mcp/score-x/cli.ts", file], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    const payload = JSON.parse(output) as { score: number; notes: string[] };
    expect(payload.score).toBeGreaterThan(0);
    expect(payload.notes.join(" ")).toMatch(/estimates/);
  }, 60000);

  it("exits 2 on a draft with nothing in it", () => {
    const folder = mkdtempSync(join(tmpdir(), "score-x-cli-bad-"));
    const file = join(folder, "draft.json");
    writeFileSync(file, JSON.stringify({ text: "   " }));
    expect(() =>
      execFileSync(process.execPath, ["--experimental-strip-types", "mcp/score-x/cli.ts", file], {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: "pipe",
      }),
    ).toThrow();
  }, 60000);
});
