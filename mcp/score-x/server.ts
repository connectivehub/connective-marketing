// The MCP server both entry points serve, built the same way as grade-content's:
// the SDK's low-level Server with plain JSON schemas.

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { callTool, TOOLS } from "./tools.ts";

export const SERVER_INFO = { name: "score-x", version: "1.0.0" };

export function createScoreServer(): Server {
  const server = new Server(SERVER_INFO, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS.map((tool) => ({ ...tool, inputSchema: { ...tool.inputSchema } as { type: "object" } })),
  }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const outcome = callTool(request.params.name, (request.params.arguments ?? {}) as Record<string, unknown>);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(outcome.payload) }],
      structuredContent: outcome.payload,
      ...(outcome.isError ? { isError: true } : {}),
    };
  });
  return server;
}
