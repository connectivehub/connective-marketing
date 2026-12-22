// score-x over MCP Streamable HTTP at /mcp.
//
//   npm run score:mcp:http -- [--port 3940] [--host 127.0.0.1]
//
// SCORE_MCP_TOKEN guards it, by the rules in mcp/http.ts.

import { serveMcpHttp } from "../http.ts";
import { createScoreServer } from "./server.ts";

serveMcpHttp({
  name: "score-x",
  defaultPort: 3940,
  tokenVariable: "SCORE_MCP_TOKEN",
  createServer: createScoreServer,
});
