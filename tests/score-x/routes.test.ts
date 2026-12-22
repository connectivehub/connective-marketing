// Intent: ticket T40, "The same post gives the same score through stdio, HTTP and the
// command." The three real entry points run as separate processes; each is stopped by its
// own handle.

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

const CLI = "mcp/score-x/cli.ts";
const STDIO = "mcp/score-x/stdio.ts";
const HTTP = "mcp/score-x/http.ts";
const TOKEN = "score-test-token";

// Whatever the machine running the tests has set, the servers start with no token.
function environment(over: Record<string, string> = {}) {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value !== undefined && name !== "SCORE_MCP_TOKEN") env[name] = value;
  }
  // Next types NODE_ENV as required on a child process environment.
  return { ...env, ...over, NODE_ENV: "test" as const };
}

const start = (script: string, args: string[] = [], env = environment()): ChildProcessWithoutNullStreams =>
  spawn(process.execPath, ["--import", "tsx", script, ...args], { env });

function command(args: string[], stdin?: string) {
  return new Promise<{ code: number | null; stdout: string }>((resolve) => {
    const child = start(CLI, args);
    let stdout = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => (stdout += chunk));
    child.on("close", (code) => resolve({ code, stdout }));
    child.stdin.end(stdin ?? "");
  });
}

async function serveHttp(env = environment()) {
  const child = start(HTTP, ["--port", "0"], env);
  const url = await new Promise<string>((resolve, reject) => {
    let log = "";
    child.stderr.on("data", (chunk) => {
      log += chunk;
      const listening = /listening on (http:\S+)/.exec(log);
      if (listening) resolve(listening[1]!);
    });
    child.on("close", () => reject(new Error(`the HTTP server did not start: ${log}`)));
  });
  return { child, url };
}

async function connect(transport: StdioClientTransport | StreamableHTTPClientTransport): Promise<Client> {
  const client = new Client({ name: "score-x-test", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

const overHttp = (url: string, token?: string) =>
  new StreamableHTTPClientTransport(
    new URL(url),
    token ? { requestInit: { headers: { authorization: `Bearer ${token}` } } } : undefined,
  );

const POST = "Most small shops lose 3 hours a week to invoicing.\n\nWhat would you add?";
// The most the tool takes in posts, long enough that the answer does not fit in one pipe write.
const LONG_THREAD = Array.from({ length: 50 }, (_, index) => `Step ${index + 1}. ${"Send the invoice today. ".repeat(40)}`);

const scored = { score: expect.any(Number) };

let stdio: Client;
let http: Client;
let server: Awaited<ReturnType<typeof serveHttp>>;

beforeAll(async () => {
  server = await serveHttp();
  stdio = await connect(
    new StdioClientTransport({ command: process.execPath, args: ["--import", "tsx", STDIO], env: environment() }),
  );
  http = await connect(overHttp(server.url));
});

afterAll(async () => {
  await stdio?.close();
  await http?.close();
  server?.child.kill();
});

describe("stdio, HTTP and the command", () => {
  it("publish the same tools on stdio and HTTP", async () => {
    const tools = await stdio.listTools();

    expect(tools.tools.map((tool) => tool.name)).toEqual(["score_post", "score_weights"]);
    expect((await http.listTools()).tools).toEqual(tools.tools);
  });

  it.each<[string, string, Record<string, unknown>, object]>([
    ["a post", "score_post", { text: POST }, scored],
    ["a thread with a picture", "score_post", { posts: [POST, "https://example.com/a"], hasMedia: true }, scored],
    ["the longest thread", "score_post", { posts: LONG_THREAD }, scored],
    ["an empty post", "score_post", { text: "   " }, { error: { code: "empty_draft" } }],
    ["the weights", "score_weights", {}, { source: { licence: "Apache-2.0" } }],
  ])("answer %s identically", async (_, name, args, expected) => {
    const viaStdio = await stdio.callTool({ name, arguments: args });
    const viaHttp = await http.callTool({ name, arguments: args });
    const viaCommand =
      name === "score_weights" ? await command(["--weights"]) : await command([], JSON.stringify(args));
    const answer = JSON.parse(viaCommand.stdout);

    expect(answer).toMatchObject(expected);
    expect(viaStdio.structuredContent).toEqual(answer);
    expect(viaHttp.structuredContent).toEqual(answer);
    expect(JSON.parse((viaStdio.content as { text: string }[])[0]!.text)).toEqual(answer);
  });
});

// The rules themselves are mcp/http.ts's, held by tests/grade/entrypoints.test.ts. These
// two hold which setting guards this server.
describe("the HTTP server's token", () => {
  it("is SCORE_MCP_TOKEN", async () => {
    const guarded = await serveHttp(environment({ SCORE_MCP_TOKEN: TOKEN }));
    try {
      await expect(connect(overHttp(guarded.url))).rejects.toThrow(/Unauthorized/);
      const client = await connect(overHttp(guarded.url, TOKEN));
      expect((await client.listTools()).tools).toHaveLength(2);
      await client.close();
    } finally {
      guarded.child.kill();
    }
  });

  it("is needed to listen beyond this computer", async () => {
    const child = start(HTTP, ["--port", "0", "--host", "0.0.0.0"]);
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    const code = await new Promise((resolve) => child.on("close", resolve));

    expect(code).toBe(2);
    expect(stderr).toContain("set SCORE_MCP_TOKEN");
  });
});
