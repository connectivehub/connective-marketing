// MCP Streamable HTTP at /mcp, stateless: every request gets its own server, so there is no
// session to lose between calls from many workers. Every HTTP entry point here serves
// through this, so the rules on who may call are written once: the bearer token, when set,
// is required, and a host other than loopback is refused without one.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { parseArgs } from "node:util";
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isBearerAuthorized } from "../lib/bearer-auth.ts";

// A batch of 200 drafts with history fits well inside this.
const MAX_BODY_BYTES = 5 * 1024 * 1024;

export interface McpHttpOptions {
  /** Names the server in everything it says on stderr. */
  name: string;
  defaultPort: number;
  /** The setting that holds the bearer token. */
  tokenVariable: string;
  createServer: () => Server;
}

const isLoopback = (host: string): boolean => /^(localhost|127(\.\d{1,3}){3}|::1|\[::1\])$/i.test(host);

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function reply(response: ServerResponse, status: number, code: number, message: string): void {
  response.writeHead(status, {
    "content-type": "application/json",
    ...(status === 401 ? { "www-authenticate": "Bearer" } : {}),
  });
  response.end(JSON.stringify({ jsonrpc: "2.0", error: { code, message }, id: null }));
}

/** The request body, or undefined once it has passed the size limit. */
async function readBody(request: IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    // Keep draining past the limit, so the client can read the refusal.
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  return size > MAX_BODY_BYTES ? undefined : Buffer.concat(chunks).toString("utf8");
}

async function handle(
  request: IncomingMessage,
  response: ServerResponse,
  createMcpServer: () => Server,
  options: { token: string; localOnly: boolean },
): Promise<void> {
  // A browser page must not reach a local server, including through DNS rebinding.
  const { origin, host } = request.headers;
  if (origin !== undefined && !isLoopback(hostnameOf(origin))) {
    return reply(response, 403, -32000, "Origin not allowed");
  }
  if (options.localOnly && !isLoopback(hostnameOf(`http://${host}`))) {
    return reply(response, 403, -32000, "Host not allowed");
  }
  if (request.url?.split("?")[0] !== "/mcp") return reply(response, 404, -32000, "Not found");
  if (options.token && !isBearerAuthorized(request.headers.authorization ?? null, options.token)) {
    return reply(response, 401, -32001, "Unauthorized");
  }
  if (request.method !== "POST") return reply(response, 405, -32000, "Method not allowed");

  const body = await readBody(request);
  if (body === undefined) return reply(response, 413, -32000, "Request body is too large");
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return reply(response, 400, -32700, "Parse error");
  }

  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  response.on("close", () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(request, response, message);
}

/** Reads `--port` and `--host` from the command line and listens until the process is stopped. */
export function serveMcpHttp({ name, defaultPort, tokenVariable, createServer: createMcpServer }: McpHttpOptions): void {
  const { values } = parseArgs({
    options: {
      port: { type: "string", default: String(defaultPort) },
      host: { type: "string", default: "127.0.0.1" },
    },
  });
  const port = Number(values.port);
  const host = values.host;
  const token = process.env[tokenVariable]?.trim() ?? "";

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(`${name}: --port must be a number from 0 to 65535`);
    process.exit(2);
  }
  if (!isLoopback(host) && !token) {
    console.error(`${name}: set ${tokenVariable} before listening on a host other than loopback`);
    process.exit(2);
  }

  const http = createServer((request, response) => {
    handle(request, response, createMcpServer, { token, localOnly: isLoopback(host) }).catch((error: unknown) => {
      console.error(`${name}: ${error instanceof Error ? error.message : "request failed"}`);
      if (!response.headersSent) reply(response, 500, -32603, "Internal error");
      else response.end();
    });
  });

  http.listen(port, host, () => {
    const address = http.address();
    const bound = typeof address === "object" && address !== null ? address.port : port;
    console.error(
      `${name} MCP listening on http://${host.includes(":") ? `[${host}]` : host}:${bound}/mcp (${token ? "bearer token required" : "no auth"})`,
    );
  });
}
