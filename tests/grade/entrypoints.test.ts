// Intent: the W3A-2 brief, "stdio, HTTP and CLI return identical results for the same
// input". The three real entrypoints run as separate processes; each is stopped by its own
// handle.

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { request } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GOOD_LINKEDIN, TK_FACEBOOK } from "./support.ts";

vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

const CLI = "mcp/grade-content/cli.ts";
const STDIO = "mcp/grade-content/stdio.ts";
const HTTP = "mcp/grade-content/http.ts";
const TOKEN = "grade-test-token";

// Whatever the machine running the tests has set, the servers start with no provider and
// only the guardrail settings named here.
function environment(over: Record<string, string> = {}) {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value !== undefined && !/(_PROVIDER|_API_KEY|^GUARDRAIL_|^ELECTION_|^GRADE_MCP_)/.test(name)) {
      env[name] = value;
    }
  }
  // Next types NODE_ENV as required on a child process environment.
  return { ...env, GUARDRAIL_CLIENT_BLOCKLIST: "Zephyr Holdings", ...over, NODE_ENV: "test" as const };
}

const start = (script: string, args: string[] = [], env = environment()): ChildProcessWithoutNullStreams =>
  spawn(process.execPath, ["--import", "tsx", script, ...args], { env });

function run(args: string[], stdin?: string, env = environment()) {
  return new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve) => {
    const child = start(CLI, args, env);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (code) => resolve({ code, stdout, stderr }));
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
  const client = new Client({ name: "grade-test", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

const overHttp = (url: string, token?: string) =>
  new StreamableHTTPClientTransport(
    new URL(url),
    token ? { requestInit: { headers: { authorization: `Bearer ${token}` } } } : undefined,
  );

function post(url: string, body: string, headers: Record<string, string> = {}) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const outgoing = request(
      url,
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      },
      (response) => {
        let text = "";
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => resolve({ status: response.statusCode!, body: text }));
      },
    );
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

const CLEAN = { text: GOOD_LINKEDIN, platform: "linkedin", identity: "leon" };
const FAILING = { text: "Our pilot with Zephyr Holdings — done.", platform: "x", identity: "leon" };
const PERSONA = {
  text: TK_FACEBOOK,
  platform: "facebook",
  identity: "tk_ong",
  layer2: true,
  history: [{ text: "Pay your staff on time.", url: "https://example.com/p/1" }],
};
const PILOT = {
  text: "The till in our kopitiam broke at 11 am on a Saturday.\n\nAsk the supplier for the repair price. Good or not?",
  platform: "threads",
  identity: "tk_ong",
  rubric: "tk-ong-pilot-1",
  bio: "Kopi and Cashflow. TK Ong is a fictional character.",
};

let stdio: Client;
let http: Client;
let server: Awaited<ReturnType<typeof serveHttp>>;
let folder: string;

beforeAll(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "grade-content-"));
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
  rmSync(folder, { recursive: true, force: true });
});

describe("the three entrypoints agree", () => {
  it("publishes the same three tools on stdio and HTTP", async () => {
    const tools = await stdio.listTools();

    expect(tools.tools.map((tool) => tool.name)).toEqual(["grade_content", "grade_batch", "list_rubrics"]);
    expect((await http.listTools()).tools).toEqual(tools.tools);
  });

  it.each<[string, string, Record<string, unknown>, string[]]>([
    ["a clean draft", "grade_content", CLEAN, []],
    ["a failing draft", "grade_content", FAILING, []],
    ["a persona draft with layer2 and history", "grade_content", PERSONA, []],
    ["a mixed batch", "grade_batch", { items: [CLEAN, { text: "" }, FAILING] }, []],
    ["a pilot draft", "grade_content", PILOT, []],
    ["a pilot draft in a blocked category", "grade_content", { ...PILOT, isDivisive: true }, []],
    [
      "a pilot batch with an invalid item",
      "grade_batch",
      { items: [PILOT, { text: "" }, { ...PILOT, platform: "facebook" }] },
      [],
    ],
    ["an unknown rubric", "grade_content", { ...CLEAN, rubric: "nope" }, []],
    ["a missing field", "grade_content", { text: "Pay on time." }, []],
    ["the rubric list", "list_rubrics", {}, ["--list-rubrics"]],
  ])("answers %s identically", async (_, name, args, flags) => {
    const viaStdio = await stdio.callTool({ name, arguments: args });
    const viaHttp = await http.callTool({ name, arguments: args });
    const viaCli = await run(flags, name === "list_rubrics" ? undefined : JSON.stringify(args));
    const expected = JSON.parse(viaCli.stdout);

    expect(viaStdio.structuredContent).toEqual(expected);
    expect(viaHttp.structuredContent).toEqual(expected);
    expect(JSON.parse((viaStdio.content as { text: string }[])[0]!.text)).toEqual(expected);
  });
});

describe("CLI", () => {
  it("exits 0 when every draft passes, 1 on a hard fail and 2 on a bad item", async () => {
    const codes = await Promise.all(
      [CLEAN, FAILING, [CLEAN, FAILING], [CLEAN, { text: "" }]].map(
        async (input) => (await run([], JSON.stringify(input))).code,
      ),
    );

    expect(codes).toEqual([0, 1, 1, 2]);
  });

  it("grades a blocked category with --rubric and exits 1", async () => {
    // The draft names no rubric, so only the flag can select the pilot's.
    const draft = { ...PILOT, rubric: undefined, isDivisive: true };
    const result = await run(["--rubric", "tk-ong-pilot-1"], JSON.stringify(draft));

    expect(result.code).toBe(1);
    expect(JSON.parse(result.stdout).layer1.hardFails).toMatchObject([{ check: "blocked_category" }]);
  });

  it("reads a file, byte-order mark and all", async () => {
    const file = path.join(folder, "draft.json");
    writeFileSync(file, `\uFEFF${JSON.stringify(CLEAN)}`, "utf8");
    const result = await run([file]);

    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ rubric: "default", layer1: { passed: true } });
  });

  it.each<[string, string[], string, string]>([
    ["text that is not JSON", [], "{not json", "invalid_json"],
    ["a file that is not there", ["no-such-draft.json"], "", "unreadable_input"],
    ["an unknown flag", ["--fast"], "", "usage"],
  ])("exits 2 on %s", async (_, args, stdin, code) => {
    const result = await run(args, stdin);

    expect(result.code).toBe(2);
    expect(JSON.parse(result.stdout)).toMatchObject({ error: { code } });
  });

  it("exits 2, and says why, when the election period is half set", async () => {
    const result = await run([], JSON.stringify(CLEAN), environment({ ELECTION_PERIOD_START: "2026-12-01" }));

    expect(result.code).toBe(2);
    expect(JSON.parse(result.stdout).error.message).toContain("must be set together");
  });
});

describe("HTTP", () => {
  const list = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });

  it("answers malformed JSON with a parse error", async () => {
    const reply = await post(server.url, "{not json");

    expect(reply.status).toBe(400);
    expect(JSON.parse(reply.body).error.code).toBe(-32700);
  });

  it("refuses a browser page and a rebound host name", async () => {
    expect((await post(server.url, list, { origin: "https://example.com" })).status).toBe(403);
    expect((await post(server.url, list, { host: "attacker.example" })).status).toBe(403);
    expect((await post(server.url, list, { origin: "http://localhost:5173" })).status).toBe(200);
  });

  it("refuses a body over 5 MB", async () => {
    const reply = await post(server.url, " ".repeat(5 * 1024 * 1024 + 1));

    expect(reply.status).toBe(413);
  });

  it("requires the bearer token when one is set", async () => {
    const guarded = await serveHttp(environment({ GRADE_MCP_TOKEN: TOKEN }));
    try {
      expect((await post(guarded.url, list)).status).toBe(401);
      expect((await post(guarded.url, list, { authorization: "Bearer wrong" })).status).toBe(401);
      const client = await connect(overHttp(guarded.url, TOKEN));
      expect((await client.listTools()).tools).toHaveLength(3);
      await client.close();
    } finally {
      guarded.child.kill();
    }
  });

  it("will not listen beyond loopback without a token", async () => {
    const child = start(HTTP, ["--port", "0", "--host", "0.0.0.0"]);
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    const code = await new Promise((resolve) => child.on("close", resolve));

    expect(code).toBe(2);
    expect(stderr).toContain("set GRADE_MCP_TOKEN");
  });
});
