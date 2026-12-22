# grade-content

Scores a draft post before a person reads it, and says what to fix. It only grades: it never writes, schedules or publishes a post. It runs on your own computer and is not deployed.

- **Layer 1** always runs. It is deterministic and makes no network call.
- **Layer 2** is a model's taste verdict. It is off unless asked for.

The grading code is in `lib/grade/`; the three entrypoints in `mcp/grade-content/` are thin wrappers around it and return the same JSON for the same input.

## Run it

From the repository root, after `npm ci`:

```bash
# CLI: a file, or JSON on stdin
npm run --silent grade:cli -- draft.json
echo '{"text":"We chase invoices on day 8, not day 60.","platform":"x","identity":"leon"}' | npm run --silent grade:cli

# MCP over stdio. Keep --silent, or npm's banner lands in the protocol stream.
npm run --silent grade:mcp:stdio

# MCP over Streamable HTTP at http://127.0.0.1:3939/mcp
npm run grade:mcp:http -- --port 3939
```

The programs read the environment they are started in, once, at start. No `.env` file is loaded.

| Variable | Effect |
| --- | --- |
| `GUARDRAIL_CLIENT_BLOCKLIST` | Comma-separated client names that hard fail a draft. |
| `ELECTION_PERIOD_START`, `ELECTION_PERIOD_END` | Policy posts dated in this range hard fail. Set both or neither. |
| `GRADE_MCP_TOKEN` | HTTP only. When set, every request needs `Authorization: Bearer <token>`. |
| `LLM_PROVIDER` and the model variables | Layer 2 only. See `.env.example`. |

The HTTP server listens on `127.0.0.1` by default. `--host` changes that, and any host other than this computer is refused unless `GRADE_MCP_TOKEN` is set. It also refuses requests from web pages on other origins, and bodies over 5 MB.

## Tools

| Tool | Input | Result |
| --- | --- | --- |
| `grade_content` | one draft | one result |
| `grade_batch` | `{ "items": [draft, ...] }`, 1 to 200 | `{ "results": [...] }` in the same order; an invalid item gets `{ "error": ... }` in its place |
| `list_rubrics` | nothing | `{ "rubrics": [{ name, version, description }] }` |

The CLI takes one draft, an array, or `{ "items": [...] }`. `--rubric <name>` and `--layer2` apply to every draft. `--list-rubrics` prints the rubrics.

CLI exit code: `0` every draft passed, `1` at least one hard fail, `2` invalid input, usage or configuration. In a batch, `2` wins over `1`.

### A draft

`text`, `platform` and `identity` are required. Unknown fields are refused.

| Field | Meaning |
| --- | --- |
| `text` | The post as it would be published. |
| `platform` | `linkedin`, `x`, `instagram`, `facebook`, `threads`, `youtube_shorts`, `substack` or `substack_notes`. |
| `identity` | `leon`, `connective_labs` or `tk_ong`. |
| `format`, `topic` | Optional. `topic` helps the repeat check. |
| `postDate` | `YYYY-MM-DD`. Needed for policy posts while an election period is set. |
| `history` | Past posts, each `{ text, url?, id?, summary?, topic? }`. Without it, repeats are not checked. |
| `bio` | The page bio, checked for TK Ong's fictional disclosure. |
| `links` | Source URLs behind the post's claims. They are not links shown in the post. |
| `isPolicyPost` | Treats the draft as policy content whatever its wording. |
| `rubric` | A name from `list_rubrics`. Defaults to `default`. |
| `layer2` | `true` asks for the model verdict. |

### A result

```jsonc
{
  "rubric": "default",
  "rubricVersion": "1.0.0",
  "layer1": {
    "score": 0,          // 0 to 100; any hard fail makes it 0
    "passed": false,
    "hardFails": [{ "check": "em_dash", "reason": "..." }],
    "signals": [{ "id": "x.reply_chain", "group": "x_ranking", "weight": 10, "score": 0, "maxScore": 14.71, "reason": "..." }],
    "fixes": [{ "signal": "em_dash", "instruction": "...", "priority": 1 }]  // 1 clears a hard fail, 2 large gain, 3 small
  },
  "layer2": { "status": "skipped", "provider": "none", "notes": "..." }  // only when asked for
}
```

A refused call returns `{ "error": { "code": "invalid_input" | "unknown_rubric", "message": "..." } }`. The CLI adds `usage`, `unreadable_input`, `invalid_json` and `config`.

## Layer 1

Hard fails: the guardrail checks in `lib/guardrails` (`client_name`, `banned_word`, `em_dash`, `platform_length`, `never_says`, `ai_label`, `tk_ong_bio`, `tk_ong_claims`, `policy_source`, `election_period`), plus `repeat`, `foreign_interference` and `forbidden_topic`.

Differences from the publishing guardrails, all stricter:

- `policy_source` and `election_period` apply to every identity, not only TK Ong.
- A statement of what an official body did or will do needs a source in `links`.
- A policy post with no `postDate` fails while an election period is set.

These are flags for a person to review, not legal advice. The policy check works on keywords, so a shop's own "my policy" next to a figure is flagged too; reword it.

Scored signals cover X ranking traits, Singapore SME grounding, platform habits, TK Ong's written register, AI-sounding wording and closeness to past posts. Every weight and word list is this team's heuristic. `lib/grade/rubrics/x-weights.ts` records the figures X has published beside each X signal, with their source. X publishes them as weights on predicted actions, not as points for wording; its current file has no bookmark weight and no penalty for links.

### Tuning and new rubrics

Edit `lib/grade/rubrics/default.ts` and raise its `version`. For a pilot, add a file beside it that spreads `DEFAULT_RUBRIC`, and list it in `lib/grade/rubrics/index.ts`.

## Layer 2

Set `layer2: true`, or pass `--layer2`. A judge-tier model (through `lib/llm.ts`) reads the draft only when Layer 1 passed with at least the rubric's `layer2.minScore` (60 in `default`).

| `status` | When |
| --- | --- |
| `graded` | The model answered. `score` is never above the Layer 1 score. |
| `skipped` | Layer 1 failed or scored too low (`provider: "none"`), or `LLM_PROVIDER` is unset (`provider: "fake"`). |
| `unavailable` | The call failed or the answer had the wrong shape. The Layer 1 result still stands. |

With a real provider, each judged draft is a paid model call, and a second one if the first answer does not match the expected shape. A batch judges one draft at a time.
