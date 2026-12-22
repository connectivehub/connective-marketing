// MCP over stdin and stdout. Stdout carries protocol messages only, so anything said to a
// person goes to stderr. Start it with `npm run --silent grade:mcp:stdio`: without
// --silent, npm prints its own banner into the protocol stream.

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createGradeServer } from "./server.ts";
import { contextFromEnv } from "./tools.ts";

const server = createGradeServer(contextFromEnv(process.env));
server.onerror = (error) => console.error(`grade-content: ${error.message}`);
await server.connect(new StdioServerTransport());
