// grade-content over MCP Streamable HTTP at /mcp.
//
//   npm run grade:mcp:http -- [--port 3939] [--host 127.0.0.1]
//
// GRADE_MCP_TOKEN guards it, by the rules in mcp/http.ts: layer2 can spend money on a
// judge model.

import { serveMcpHttp } from "../http.ts";
import { createGradeServer } from "./server.ts";
import { contextFromEnv } from "./tools.ts";

const context = contextFromEnv(process.env);
serveMcpHttp({
  name: "grade-content",
  defaultPort: 3939,
  tokenVariable: "GRADE_MCP_TOKEN",
  createServer: () => createGradeServer(context),
});
