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
| `isDivisive` | Marks the draft as a divisive take. No wording reveals one, so the caller has to declare it. Only a rubric that blocks the category acts on it. |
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
    "signals": [{ "id": "x.reply_chain", "group": "x_ranking", "weight": 10, "score": 0, "maxScore": 11.76, "reason": "..." }],
    "fixes": [{ "signal": "em_dash", "instruction": "...", "priority": 1 }]  // 1 clears a hard fail, 2 large gain, 3 small
  },
  "layer2": { "status": "skipped", "provider": "none", "notes": "..." }  // only when asked for
}
```

A refused call returns `{ "error": { "code": "invalid_input" | "unknown_rubric", "message": "..." } }`. The CLI adds `usage`, `unreadable_input`, `invalid_json` and `config`.

## Layer 1

Hard fails: the guardrail checks in `lib/guardrails` (`client_name`, `banned_word`, `em_dash`, `platform_length`, `never_says`, `ai_label`, `tk_ong_bio`, `tk_ong_claims`, `policy_source`, `election_period`), plus `repeat`, `foreign_interference`, `forbidden_topic` and `blocked_category`.

Differences from the publishing guardrails, all stricter:

- `policy_source` and `election_period` apply to every identity, not only TK Ong.
- A statement of what an official body did or will do needs a source in `links`.
- A policy post with no `postDate` fails while an election period is set.

These are flags for a person to review, not legal advice.

The policy check works on keywords, with one exception for TK Ong's own shop rules. In a `tk_ong` draft the words "My policy is" do not make a post a policy post. Every other policy or government word in the draft still does, as do `isPolicyPost: true` and a statement about an official body. So "our policy", "the new policy" and "My policy: ..." are still flagged, and so is "My policy is" from another identity. A view on government policy worded "My policy is ..." with no other such word needs `isPolicyPost: true`.

Scored signals cover X ranking traits, Singapore SME grounding, platform habits, TK Ong's written register, AI-sounding wording and closeness to past posts. Every weight and word list is this team's heuristic. `lib/grade/rubrics/x-weights.ts` records the figures X has published beside each X signal, with their source. X publishes them as weights on predicted actions, not as points for wording; its current file has no bookmark weight and no penalty for links.

### Tuning and new rubrics

Edit `lib/grade/rubrics/default.ts` and raise its `version`. For a pilot, add a file beside it that spreads `DEFAULT_RUBRIC`, and list it in `lib/grade/rubrics/index.ts`. Two optional rubric fields are a pilot's own: `blockedCategories` and `weeklyMix`. A rubric that sets neither behaves exactly as before.

## The TK Ong pilot rubric

`tk-ong-pilot-1` is the rubric for the Kopi and Cashflow pilot. It spreads `default`, so the weights and word lists are the same, and adds the formats and rules the pilot needs.

**The bio must say he is fictional.** A draft with no `bio`, or with a bio that does not say so, hard-fails `tk_ong_bio`.

**Policy and divisive posts are blocked.** The rubric sets `blockedCategories: ["policy", "divisive"]`, so either one is a `blocked_category` hard fail whose fix is to hold the post until Leon approves that category. Policy is what the grader already detects (`POLICY_KEYWORDS`, an official claim, or `isPolicyPost`) and, for this block only, the words "grant", "grants", "subsidy" and "subsidies". A policy take that uses none of these has to arrive as `isPolicyPost: true`. A divisive take cannot be read off the wording, so it has to arrive as `isDivisive: true`. A policy post reports `blocked_category` beside its own compliance check; a post in both categories gets one `blocked_category` naming both. The block reaches an approval queue only where that queue grades with this rubric. The text pipeline (`lib/pipeline/text-drafts.ts`) does: it grades every TK Ong draft with it, passes the page bio it was given, and sets `isPolicyPost` and `isDivisive` from the take's `categories`, which the mining step records. It holds a marked take's TK Ong drafts as `failed`; the other identities stay on `default`.

**Approving a category** means removing it from `blockedCategories` and raising the rubric's `version`. The next pipeline run grades the held drafts again, however old their call, without rewriting them. Those that pass join the approval queue and that run's approval prompt. A held draft that still fails stays as it was and is graded again on later runs; once its category is approved, the run's report says what else stops it. The pipeline passes no source links, so a policy draft that fails `policy_source` stays held. Nor is a draft queued if its take has since been killed or used, its take now repeats a past post, or its words were withheld for naming a client.

**Its own officialdom terms.** "named official", "civil servant", "permanent secretary" and "statutory board" join the "ministers or officials" topic, matched as whole words.

**Its own per-platform formats**, from `skills/produce/tk-ong/platforms/`. The other platforms keep the default bands.

| Platform | Scored |
| --- | --- |
| X | 60 to 200 characters, at most 1 hashtag, no greeting ("Dear [someone]," is allowed). |
| Threads | 40 characters to under 300, no hashtags in the text, no greeting. |
| Instagram | A caption of 2 to 5 lines, at most 3 hashtags, opening "Hi friends,". |
| Facebook | 40 to 120 words, no hashtags, opening "Hi friends,". `platforms/facebook.md` counts words, and this grader counts characters, so the band is a stand-in: about six characters a word puts 40 to 120 words at roughly 240 to 720 characters. |

A greeting is one `PlatformRules` field, `greeting: { line, mode }`, and it is scored as part of `platform.structure` with a fix that names the greeting. A rubric that sets no greeting scores exactly as before.

What those format files say that is **not** scored, because it needs a person or a news event: X threads for a news item and a hashtag for a live topic; Threads' one topic tag, posting within hours of news, and answering early replies; Instagram's carousel carrying the content and its plain search words; Facebook's photo choice, the once-a-week "Hehehe", and replies to comments. Sentence counts are not scored either, on any platform: the current X picks run three to four short sentences.

`weeklyMix` records the intended week from the bible: `{ useful: 5, divisive: 1, ai: 1 }`, which is about five useful or relatable posts, one divisive post, and at most one that touches tools or AI. It is data for whoever plans the week. **A per-post grader cannot enforce a weekly count**, because one draft says nothing about how many others were published that week. Nothing here counts, schedules or publishes a post.

### The golden eval

`tests/grade/fixtures/tk-ong-golden-50.json` holds 50 invented posts against this rubric, labelled `great`, `slop` or `violation`, over X, Threads, Instagram and Facebook. Each entry carries its grade inputs and its expected outcome. `npm test` checks that every post gets the outcome it lists, that every `great` post scores above every `slop` post, that every `slop` post has no hard fail (so the ranking rests on the soft signals), and that two runs agree.

## Layer 2

Set `layer2: true`, or pass `--layer2`. A judge-tier model (through `lib/llm.ts`) reads the draft only when Layer 1 passed with at least the rubric's `layer2.minScore` (60 in `default`).

| `status` | When |
| --- | --- |
| `graded` | The model answered. `score` is never above the Layer 1 score. |
| `skipped` | Layer 1 failed or scored too low (`provider: "none"`), or `LLM_PROVIDER` is unset (`provider: "fake"`). |
| `unavailable` | The call failed or the answer had the wrong shape. The Layer 1 result still stands. |

With a real provider, each judged draft is a paid model call, and a second one if the first answer does not match the expected shape. A batch judges one draft at a time.
