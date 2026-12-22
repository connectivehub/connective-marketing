// MCP over stdin and stdout. Stdout carries protocol messages only, so anything
// said to a person goes to stderr. Start it with `npm run --silent score:mcp:stdio`.

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createScoreServer } from "./server.ts";

const server = createScoreServer();
server.onerror = (error) => console.error(`score-x: ${error.message}`);
await server.connect(new StdioServerTransport());
