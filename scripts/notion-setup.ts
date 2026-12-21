// Notion database setup for SPEC.md (T02). Only the dry run exists in this wave:
// creating databases needs Leon's OK and a token, so no live path is written here.
import { renderDryRun } from "../lib/schemas/dry-run.ts";

if (process.argv.slice(2).includes("--dry-run")) {
  process.stdout.write(renderDryRun());
  process.exit(0);
}

process.stderr.write(
  "Live Notion database creation is not available in this wave. Run with --dry-run. " +
    "Creating databases needs Leon's OK and a NOTION_TOKEN.\n",
);
process.exit(1);
