// The MCP server both transports serve. It uses the SDK's low-level Server so the tools
// publish plain JSON schemas, the same ones the input check follows.

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { callTool, TOOLS, type ToolContext } from "./tools.ts";

export const SERVER_INFO = { name: "grade-content", version: "1.0.0" };

export function createGradeServer(context: ToolContext): Server {
  const server = new Server(SERVER_INFO, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS.map((tool) => ({ ...tool, inputSchema: { ...tool.inputSchema } as { type: "object" } })),
  }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const outcome = await callTool(request.params.name, request.params.arguments ?? {}, context);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(outcome.payload) }],
      structuredContent: outcome.payload,
      ...(outcome.isError ? { isError: true } : {}),
    };
  });
  return server;
}
