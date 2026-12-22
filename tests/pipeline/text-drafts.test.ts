// Intent: docs/handoff/WAVE-3A-BRIEF.md, W3A-3 (the whole text loop on fakes; off record
// calls excluded; hard failed drafts never queued; the approval prompt goes only through the
// fake or stubbed Telegram adapter; nothing marked approved), tickets T06 (words as Leon
// said them), T19 (repeats) and SPEC.md "Error handling" (a rerun never duplicates). The
// same brief, W3A-4: TK Ong's policy and divisive posts stay blocked from the approval queue,
// ticket T26 (only calls Leon marks are read, and no real source without a blocklist), and
// docs/GRADE-CONTENT.md, the TK Ong pilot rubric: held drafts are queued once Leon approves their
// category. Every call, post and name here is invented.

import { afterEach, describe, expect, it, vi } from "vitest";
import { decideDraft } from "../../lib/approvals/decide";
import { handleTelegramUpdate } from "../../lib/approvals/telegram-webhook";
import { batchPrompts, type Graded } from "../../lib/pipeline/approval-prompts";
import { TK_ONG_PILOT_1, type BlockedCategory } from "../../lib/grade/rubrics";
import { mineTakes } from "../../lib/pipeline/mine";
import { runTextPipeline, type TextPipelineOptions } from "../../lib/pipeline/text-drafts";
import type { Draft, HistoryPost } from "../../lib/schemas/types";
import { createSkillLoader } from "../../lib/skills/loader";
import { createStore, resetStore, type RecordStore } from "../../lib/store";
import type { LlmResponse } from "../../src/adapters/llm";
import { FakeApprovalAdapter } from "../../src/adapters/providers/fake/approval";
import { FakeLlmAdapter } from "../../src/adapters/providers/fake/llm";
import { FakeSourceAdapter, type FakeNote } from "../../src/adapters/providers/fake/source";
import { FakeTranscriptionAdapter } from "../../src/adapters/providers/fake/transcription";
import { GranolaSourceAdapter } from "../../src/adapters/providers/granola/source";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { TelegramApprovalAdapter } from "../../src/adapters/providers/telegram/approval";
import type { SourceDoc } from "../../src/adapters/source";
import { note, urls, vendor } from "../adapters/granola.vendor";
import { useNoNetwork } from "../adapters/support";
import { CONFIG, TK_FACEBOOK, TK_INSTAGRAM } from "../grade/support";

useNoNetwork();

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetStore();
});

const SINCE = "2026-12-14T00:00:00.000Z";

const QUOTE = "Chasing invoices on day 8 instead of day 60 is the cheapest cashflow fix an SME has.";
const SECRET_LINE = "My private view on their payroll is not for posting.";
const BIO = "Kopi and Cashflow. TK Ong is a fictional character, not a real person.";

const CALL: FakeNote = {
  id: "meeting-101",
  // 1 am on 21 December in Singapore.
  startedAt: "2026-12-20T17:00:00.000Z",
  title: "[use] Weekly planning call",
  speakers: ["Speaker B", "Leon"],
  transcript: [
    "Speaker B: So when do you chase a late payer?",
    "Leon: Chasing invoices on day 8 instead of day 60 is the cheapest",
    "Leon: cashflow fix an SME has.",
    "Speaker B: We usually wait until month end.",
  ].join("\n"),
};

// CALL as an adapter hands it over.
const READ: SourceDoc = { ...CALL, title: "Weekly planning call", usable: true };

const OFF_RECORD: FakeNote = {
  id: "meeting-102",
  startedAt: "2026-12-21T02:00:00.000Z",
  title: "[use] Off the record: staffing",
  speakers: ["Leon"],
  transcript: `Leon: ${SECRET_LINE}`,
};

const reply = (json: unknown): LlmResponse => ({
  text: JSON.stringify(json),
  json,
  provider: "fake",
  model: "fake-cheap",
});

const proposal = (words: string, identities: string[], categories: string[] = []) => ({
  words,
  topic: "late payment",
  stance: "Chase early.",
  identities,
  categories,
});

const takesReply = (...takes: ReturnType<typeof proposal>[]) => reply({ takes });
const post = (body: string) => reply({ body });

const LINKEDIN_POST = [
  "We chase invoices on day 8, not day 60.",
  "A S$3,200 invoice that waits 45 days is money your customer is using for free.",
  "Which invoice in your company has waited the longest?",
].join("\n\n");
const X_POST = "We chase invoices on day 8, not day 60. Which one of yours has waited longest?";

interface Loop {
  store: RecordStore;
  llm: FakeLlmAdapter;
  approval: FakeApprovalAdapter;
  options: TextPipelineOptions;
}

function loop(replies: LlmResponse[], docs: FakeNote[] = [CALL], over: Partial<TextPipelineOptions> = {}): Loop {
  const store = createStore();
  const llm = new FakeLlmAdapter(replies);
  const approval = new FakeApprovalAdapter();
  const complete = llm.complete.bind(llm);
  return {
    store,
    llm,
    approval,
    options: {
      since: SINCE,
      source: new FakeSourceAdapter(docs),
      approval,
      store,
      guardrails: CONFIG,
      complete,
      completeDraft: complete,
      tkOngBio: BIO,
      ...over,
    },
  };
}

const sentPrompts = (approval: FakeApprovalAdapter) =>
  approval.calls.filter((call) => call.method === "send").map((call) => call.input as { text: string; options: { id: string }[] });

const where = ({ identity, platform, status }: Draft) => `${identity} ${platform} ${status}`;

describe("the whole text loop on fakes (W3A-3)", () => {
  const replies = () => [
    takesReply(proposal(QUOTE, ["leon", "tk_ong"])),
    post(LINKEDIN_POST),
    post("Chase invoices on day 8 \u2014 not day 60."),
    post(TK_INSTAGRAM),
    post("We can leverage one reminder on day 8. Good or not?"),
    post(TK_FACEBOOK),
    post("Zephyr Holdings paid on day 8. Good or not?"),
  ];

  it("queues the drafts that pass as drafts and saves the hard fails with their reasons", async () => {
    const { store, options } = loop(replies());

    const report = await runTextPipeline(options);

    expect(report.errors).toEqual([]);
    expect(store.drafts.map(where)).toEqual([
      "leon linkedin draft",
      "leon x failed",
      "tk_ong instagram draft",
      "tk_ong threads failed",
      "tk_ong facebook draft",
      "tk_ong x failed",
    ]);
    const failed = store.drafts.filter((draft) => draft.status === "failed");
    expect(failed.map((draft) => draft.error?.split(":")[0])).toEqual(["em_dash", "banned_word", "client_name"]);
    expect(report.queued.map(({ draft }) => draft)).toEqual(store.drafts.filter((draft) => draft.status === "draft"));
    for (const draft of store.drafts) {
      expect(draft).toMatchObject({ take_id: store.takes[0]!.id, format: "text", ai_label_required: false });
      expect(draft.approved_by).toBeUndefined();
      expect(draft.approved_at).toBeUndefined();
    }
  });

  it("sends one approval prompt, listing only the queued drafts", async () => {
    const { store, approval, options } = loop(replies());

    const report = await runTextPipeline(options);

    const queued = store.drafts.filter((draft) => draft.status === "draft").map((draft) => draft.id);
    const prompts = sentPrompts(approval);
    expect(prompts).toHaveLength(1);
    expect(prompts[0]!.options.map((option) => option.id)).toEqual(queued);
    expect(prompts[0]!.text).toContain(LINKEDIN_POST);
    expect(prompts[0]!.text).not.toContain("\u2014");
    expect(prompts[0]!.text).not.toContain("leverage");
    expect(report.sent).toEqual([{ messageId: "fake-message-1", draftIds: queued }]);
  });

  it("keeps a hard failed draft out of reach of approval", async () => {
    const { store, options } = loop(replies());
    await runTextPipeline(options);
    const failed = store.drafts.find((draft) => draft.status === "failed")!;

    const decision = decideDraft(store, { id: failed.id, action: "approve", approvedBy: "Leon", now: SINCE });

    expect(decision).toEqual({ kind: "not_draft", status: "failed" });
  });

  it("saves no client name, from a call's title or from a failed draft", async () => {
    const { store, options } = loop(replies(), [{ ...CALL, title: "[use] Zephyr Holdings weekly call" }]);

    await runTextPipeline(options);

    expect(store.sources[0]!.title).toBe("[withheld]");
    expect(store.drafts.at(-1)!.body).toBe("[withheld]");
    expect(JSON.stringify(store)).not.toContain("Zephyr");
  });

  it("never reads an off record call to a model or saves it", async () => {
    const { store, llm, options } = loop(replies(), [CALL, OFF_RECORD]);

    await runTextPipeline(options);

    expect(llm.calls.length).toBeGreaterThan(0);
    expect(JSON.stringify(llm.calls)).not.toContain(SECRET_LINE);
    expect(store.sources.map((source) => source.meeting_id)).toEqual(["meeting-101"]);
  });

  it("neither requests, saves nor reads for takes a Granola call Leon has not marked (T26)", async () => {
    const said = (text: string) => [
      { speaker: { source: "microphone", attribution: "me", name: "Leon" }, text, start_time: CALL.startedAt },
    ];
    const fetch = vendor([
      note("not_markedmarkedma", CALL.startedAt, { title: "[use] Weekly planning call", transcript: said(QUOTE) }),
      note("not_unmarkedunmark", "2026-12-21T03:00:00.000Z", { title: "Payroll catch-up", transcript: said(SECRET_LINE) }),
    ]);
    const { store, llm, options } = loop(replies(), [], {
      source: new GranolaSourceAdapter({ apiKey: "test-key", fetch }),
    });

    await runTextPipeline(options);

    expect(urls(fetch).filter((url) => url.includes("not_unmarkedunmark"))).toEqual([]);
    expect(store.sources.map((source) => [source.meeting_id, source.title])).toEqual([
      ["not_markedmarkedma", "Weekly planning call"],
    ]);
    expect(store.takes.map((take) => take.source_ref)).toEqual(["not_markedmarkedma"]);
    expect(JSON.stringify(llm.calls)).not.toContain(SECRET_LINE);
  });

  it.each([
    ["granola", "GRANOLA_API_KEY"],
    ["notion_notes", "NOTION_TOKEN"],
  ])("asks nothing of %s while the client blocklist is blank, and says which setting is missing (T26)", async (provider, key) => {
    vi.stubEnv("SOURCE_PROVIDER", provider);
    vi.stubEnv(key, "test-key");
    vi.stubEnv("GUARDRAIL_CLIENT_BLOCKLIST", " , ");
    const fetch = vi.fn<Fetch>();
    vi.stubGlobal("fetch", fetch);

    await expect(runTextPipeline({ since: SINCE, store: createStore() })).rejects.toThrow("GUARDRAIL_CLIENT_BLOCKLIST");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("saves the take in Leon's words, dated by the Singapore day of the call", async () => {
    const { store, options } = loop(replies());

    await runTextPipeline(options);

    expect(store.takes).toEqual([
      {
        id: expect.stringMatching(/^take-[0-9a-f]{12}$/),
        words: QUOTE,
        speaker: "Leon",
        date: "2026-12-21",
        source_ref: "meeting-101",
        source_type: "call",
        topic: "late payment",
        stance: "Chase early.",
        heat: 0,
        status: "fresh",
        identities: ["leon", "tk_ong"],
        categories: [],
      },
    ]);
  });

  it("asks the models with the mining prompt and each identity's own bible", async () => {
    const { llm, options } = loop(replies());

    await runTextPipeline(options);

    const systems = llm.calls.map((call) => (call.input as { system: string }).system);
    const skills = createSkillLoader();
    const leon = skills.read("produce/leon/bible.md").body;
    const tkOng = skills.read("produce/tk-ong/bible.md").body;
    expect(systems[0]).toContain("Only lines spoken by Leon.");
    expect(systems[1]).toContain(skills.read("produce/SKILL.md").body);
    expect(systems[1]).toContain(leon);
    expect(systems[1]).not.toContain(tkOng);
    expect(systems[3]).toContain(tkOng);
    expect(systems[3]).toContain(skills.read("produce/tk-ong/platforms/instagram.md").body);
  });

  it("adds, writes and sends nothing on a second run over the same calls", async () => {
    const { store, llm, approval, options } = loop(replies());
    await runTextPipeline(options);
    const before = structuredClone(store);
    const calls = llm.calls.length;

    const again = await runTextPipeline(options);

    expect(store).toEqual(before);
    expect(llm.calls).toHaveLength(calls);
    expect(sentPrompts(approval)).toHaveLength(1);
    expect(again).toMatchObject({ takes: [], queued: [], failed: [], sent: [] });
  });

  it("fails TK Ong's drafts when the page bio does not say he is fictional", async () => {
    const { store, options } = loop(replies(), [CALL], { tkOngBio: "Started with two lorries." });

    await runTextPipeline(options);

    expect(store.drafts.filter((draft) => draft.identity === "tk_ong").map((draft) => draft.status)).toEqual([
      "failed",
      "failed",
      "failed",
      "failed",
    ]);
    expect(store.drafts[2]!.error).toContain("tk_ong_bio");
  });
});

describe("TK Ong's policy and divisive posts stay out of the approval queue (W3A-4)", () => {
  // No word or number here makes a post policy or divisive, so only the take's mark can.
  const PLAIN = "Hi friends,\nChase the invoice early, not late.\nGood or not?";
  const GRANT = "Hi friends,\nMake the grant form one page.\nGood or not?";
  const LEON_GRANT = "Chase the grant claim early, not late. Which of yours is still waiting?";

  // Leon's two channels are drafted first, then TK Ong's instagram, threads, facebook and x.
  const replies = (categories: string[], leon: string, tkOng: string[]) => [
    takesReply(proposal(QUOTE, ["leon", "tk_ong"], categories)),
    post(leon),
    post(leon),
    ...tkOng.map(post),
  ];

  it.each(["policy", "divisive"])("holds every TK Ong draft of a %s take and queues Leon's", async (category) => {
    const { store, approval, options } = loop(replies([category], X_POST, [PLAIN, PLAIN, PLAIN, PLAIN]));

    const report = await runTextPipeline(options);

    expect(store.drafts.map(where)).toEqual([
      "leon linkedin draft",
      "leon x draft",
      "tk_ong instagram failed",
      "tk_ong threads failed",
      "tk_ong facebook failed",
      "tk_ong x failed",
    ]);
    expect(report.failed.map(({ hardFails }) => hardFails.map((fail) => fail.check))).toEqual(
      Array(4).fill(["blocked_category"]),
    );
    expect(sentPrompts(approval)[0]!.options.map((option) => option.id)).toEqual(
      store.drafts.slice(0, 2).map((draft) => draft.id),
    );
  });

  it("holds a TK Ong draft that turns to a grant though its take was not marked", async () => {
    const { store, options } = loop(replies([], LEON_GRANT, [GRANT, PLAIN, PLAIN, PLAIN]));

    await runTextPipeline(options);

    expect(store.drafts.map(where)).toEqual([
      "leon linkedin draft",
      "leon x draft",
      "tk_ong instagram failed",
      "tk_ong threads draft",
      "tk_ong facebook draft",
      "tk_ong x draft",
    ]);
    expect(store.drafts[2]!.error).toMatch(/^blocked_category:/);
  });

  it("holds every TK Ong draft when no page bio is given", async () => {
    const { options } = loop(replies([], X_POST, [PLAIN, PLAIN, PLAIN, PLAIN]), [CALL], { tkOngBio: undefined });

    const report = await runTextPipeline(options);

    expect(report.queued.map(({ draft }) => draft.identity)).toEqual(["leon", "leon"]);
    expect(report.failed.map(({ hardFails }) => hardFails.map((fail) => fail.check))).toEqual(
      Array(4).fill(["tk_ong_bio"]),
    );
  });

  describe("until Leon approves their category", () => {
    const FORM = "Make the grant form one page.";
    const EXPAND = "A boss who cannot read the accounts should not expand.";
    const HELD_CALL: FakeNote = { ...CALL, transcript: `Leon: ${FORM}\nLeon: ${EXPAND}` };
    // Four drafts of the policy take, then four of the divisive one.
    const heldReplies = (policyDraft = PLAIN) => [
      takesReply(proposal(FORM, ["tk_ong"], ["policy"]), proposal(EXPAND, ["tk_ong"], ["divisive"])),
      ...Array.from({ length: 4 }, () => post(policyDraft)),
      ...Array.from({ length: 4 }, () => post(PLAIN)),
    ];

    // Leon approves a category by taking it out of the pilot rubric, so the test does the same.
    const blocked = TK_ONG_PILOT_1.blockedCategories!;
    const approve = (category: BlockedCategory) => {
      TK_ONG_PILOT_1.blockedCategories = blocked.filter((name) => name !== category);
    };
    afterEach(() => {
      TK_ONG_PILOT_1.blockedCategories = blocked;
    });

    it("queues that category's drafts once, unrewritten, from a call the run no longer reads", async () => {
      const { store, llm, approval, options } = loop(heldReplies(), [HELD_CALL]);
      await runTextPipeline(options);
      const divisive = structuredClone(store.drafts.slice(4));
      const modelCalls = llm.calls.length;

      approve("policy");
      const report = await runTextPipeline({ ...options, since: "2026-12-21T00:00:00.000Z" });
      const again = await runTextPipeline(options);

      const released = store.drafts.slice(0, 4);
      expect(released.map(where)).toEqual([
        "tk_ong instagram draft",
        "tk_ong threads draft",
        "tk_ong facebook draft",
        "tk_ong x draft",
      ]);
      for (const draft of released) expect(draft).not.toHaveProperty("error");
      expect(store.drafts.slice(4)).toEqual(divisive);
      expect(report.queued.map(({ draft }) => draft)).toEqual(released);
      expect(sentPrompts(approval).map((prompt) => prompt.options.map((option) => option.id))).toEqual([
        released.map((draft) => draft.id),
      ]);
      expect(llm.calls).toHaveLength(modelCalls);
      expect(again.queued).toEqual([]);
    });

    it("holds a draft that still fails another check, says why, and queues it once it passes", async () => {
      const { store, options } = loop(heldReplies(), [HELD_CALL]);
      await runTextPipeline(options);
      const before = structuredClone(store.drafts);
      const policyIds = before.slice(0, 4).map(({ id }) => id);
      approve("policy");

      const withoutBio = await runTextPipeline({ ...options, tkOngBio: undefined });

      expect(store.drafts).toEqual(before);
      expect(withoutBio.skipped).toEqual(
        policyIds.map((ref) => ({ ref, reason: expect.stringMatching(/^Still held\. tk_ong_bio: /) })),
      );

      const withBio = await runTextPipeline(options);

      expect(withBio.queued.map(({ draft }) => draft.id)).toEqual(policyIds);
    });

    const PAST: HistoryPost = {
      id: "history-2",
      identity: "leon",
      platform: "linkedin",
      posted_at: "2026-12-19T02:00:00.000Z",
      url: "https://example.com/posts/grant-form",
      text: FORM,
      summary: FORM,
      topic: "late payment",
      source: "published",
    };

    it.each<[string, (store: RecordStore) => void]>([
      ["Leon has since killed", (store) => void (store.takes[0]!.status = "killed")],
      ["now repeats a past post", (store) => void store.history.push(PAST)],
    ])("still holds the drafts of a take that %s", async (_, change) => {
      const { store, options } = loop(heldReplies(), [HELD_CALL]);
      await runTextPipeline(options);
      change(store);
      approve("policy");

      const report = await runTextPipeline(options);

      expect(report.queued).toEqual([]);
      expect(store.drafts.map((draft) => draft.status)).toEqual(Array(8).fill("failed"));
    });

    it("never queues a draft whose words were withheld for naming a client", async () => {
      const { store, options } = loop(heldReplies("Hi friends,\nZephyr Holdings paid late.\nGood or not?"), [
        HELD_CALL,
      ]);
      await runTextPipeline(options);
      approve("policy");

      const report = await runTextPipeline(options);

      expect(report.queued).toEqual([]);
      expect(store.drafts.slice(0, 4).map((draft) => [draft.status, draft.body])).toEqual(
        Array(4).fill(["failed", "[withheld]"]),
      );
    });
  });
});

describe("failures and decisions between runs (SPEC.md, error handling)", () => {
  const rateLimited = { provider: "groq", code: "rate_limit", message: "slow down", retryable: true } as const;

  /** Fails the given model call, counted from 1, and answers the rest from the fake. */
  function failingOn(llm: FakeLlmAdapter, failingCall: number) {
    let calls = 0;
    return (request: Parameters<FakeLlmAdapter["complete"]>[0]) => {
      calls += 1;
      llm.failWith = calls === failingCall ? rateLimited : undefined;
      return llm.complete(request);
    };
  }

  it("reports a failed model call and writes only that draft on the next run", async () => {
    const { store, llm, options } = loop([takesReply(proposal(QUOTE, ["leon"])), post(X_POST), post(LINKEDIN_POST)]);
    const complete = failingOn(llm, 2);

    const first = await runTextPipeline({ ...options, complete, completeDraft: complete });

    expect(first.errors).toEqual([{ ref: expect.stringMatching(/-leon-linkedin$/), reason: "groq rate_limit: slow down" }]);
    expect(store.drafts.map(where)).toEqual(["leon x draft"]);

    const second = await runTextPipeline({ ...options, complete, completeDraft: complete });

    expect(second.errors).toEqual([]);
    expect(store.takes).toHaveLength(1);
    expect(store.drafts.map(where)).toEqual(["leon x draft", "leon linkedin draft"]);
    expect(second.sent.flatMap((sent) => sent.draftIds)).toEqual([store.drafts[1]!.id]);
  });

  it("mines a call again when mining it failed", async () => {
    const { store, llm, options } = loop([takesReply(proposal(QUOTE, ["leon"])), post(LINKEDIN_POST), post(X_POST)]);
    const complete = failingOn(llm, 1);

    const first = await runTextPipeline({ ...options, complete, completeDraft: complete });
    await runTextPipeline({ ...options, complete, completeDraft: complete });

    expect(first.errors).toEqual([{ ref: "meeting-101", reason: "groq rate_limit: slow down" }]);
    expect(store.drafts.map(where)).toEqual(["leon linkedin draft", "leon x draft"]);
  });

  it("writes nothing more for a take Leon killed after the first run", async () => {
    const { store, llm, options } = loop([takesReply(proposal(QUOTE, ["leon"])), post(X_POST), post(LINKEDIN_POST)]);
    const complete = failingOn(llm, 2);
    await runTextPipeline({ ...options, complete, completeDraft: complete });
    store.takes[0]!.status = "killed";

    await runTextPipeline({ ...options, complete, completeDraft: complete });

    expect(store.drafts.map(where)).toEqual(["leon x draft"]);
  });

  it("keeps the drafts queued when the approval prompt cannot be sent", async () => {
    const { store, approval, options } = loop([
      takesReply(proposal(QUOTE, ["leon"])),
      post(LINKEDIN_POST),
      post(X_POST),
    ]);
    approval.failWith = { provider: "telegram", code: "transient", message: "no answer", retryable: true };

    const report = await runTextPipeline(options);

    expect(store.drafts.map(where)).toEqual(["leon linkedin draft", "leon x draft"]);
    expect(report.sent).toEqual([]);
    expect(report.unsent).toEqual([
      { draftIds: store.drafts.map((draft) => draft.id), reason: "telegram transient: no answer" },
    ]);
  });
});

describe("repeats (T19)", () => {
  it("drafts nothing from a take that repeats a past post, and says which", async () => {
    const past: HistoryPost = {
      id: "history-1",
      identity: "leon",
      platform: "linkedin",
      posted_at: "2026-11-02T02:00:00.000Z",
      url: "https://example.com/posts/invoices",
      text: QUOTE,
      summary: "Chase invoices early.",
      topic: "late payment",
      source: "published",
    };
    const { store, llm, options } = loop([takesReply(proposal(QUOTE, ["leon"]))]);
    store.history.push(past);

    const report = await runTextPipeline(options);

    expect(store.drafts).toEqual([]);
    expect(llm.calls).toHaveLength(1);
    expect(report.skipped).toEqual([{ ref: store.takes[0]!.id, reason: `Repeats a past post: ${past.url}` }]);
  });
});

describe("mined takes are Leon's own words (T06, prompts/mine-takes.md)", () => {
  async function mine(words: string, doc: SourceDoc = READ) {
    const llm = new FakeLlmAdapter([takesReply(proposal(words, ["leon"]))]);
    const mined = await mineTakes(doc, {
      complete: llm.complete.bind(llm),
      prompt: "mine",
      blocklist: CONFIG.clientBlocklist,
    });
    return mined.takes.map((take) => take.words);
  }

  it("keeps a quote the transcript splits across two of his lines", async () => {
    expect(await mine(QUOTE)).toEqual([QUOTE]);
  });

  it.each([
    ["another speaker's line", "We usually wait until month end."],
    ["words he did not say", "Chasing invoices on day 1 is the cheapest cashflow fix an SME has."],
    ["a quote stitched across another speaker", "when do you chase a late payer chasing invoices"],
  ])("drops %s", async (_, words) => {
    expect(await mine(words)).toEqual([]);
  });

  it("checks only the wording where the notes name no speakers", async () => {
    const notes: SourceDoc = { ...READ, speakers: [], transcript: "We chase on day 8.\nNot day 60." };

    expect(await mine("We chase on day 8. Not day 60.", notes)).toEqual(["We chase on day 8. Not day 60."]);
  });

  it("mines nothing from a reply that does not say whether a take is policy or divisive", async () => {
    const { categories: _, ...unmarked } = proposal(QUOTE, ["tk_ong"]);
    const llm = new FakeLlmAdapter([reply({ takes: [unmarked] })]);

    const mined = await mineTakes(READ, { complete: llm.complete.bind(llm), prompt: "mine", blocklist: [] });

    expect(mined).toEqual({ takes: [], dropped: ["fake returned takes in the wrong shape."] });
  });

  it("keeps every mark when one quote is proposed twice", async () => {
    const llm = new FakeLlmAdapter([
      takesReply(proposal(QUOTE, ["tk_ong"], ["divisive"]), proposal(QUOTE, ["tk_ong"], ["policy"]), proposal(QUOTE, ["tk_ong"])),
    ]);

    const mined = await mineTakes(READ, { complete: llm.complete.bind(llm), prompt: "mine", blocklist: [] });

    expect(mined.takes.map((take) => take.categories)).toEqual([["divisive", "policy"]]);
  });

  it("drops a take that names a blocklisted client", async () => {
    const doc: SourceDoc = { ...READ, transcript: "Leon: Zephyr Holdings always pays late." };

    expect(await mine("Zephyr Holdings always pays late.", doc)).toEqual([]);
  });
});

describe("the approval prompt over Telegram (T22), stubbed", () => {
  const telegramFetch = () =>
    vi.fn<Fetch>(async () => Response.json({ ok: true, result: { message_id: 41 } }));
  const sentBody = (fetch: ReturnType<typeof telegramFetch>) =>
    JSON.parse(String(fetch.mock.calls[0]![1]!.body)) as {
      chat_id: string;
      text: string;
      reply_markup: { inline_keyboard: { text: string; callback_data: string }[][] };
    };
  const replies = () => [takesReply(proposal(QUOTE, ["leon"])), post(LINKEDIN_POST), post(X_POST)];

  it("goes to Leon's chat when APPROVAL_PROVIDER is telegram", async () => {
    vi.stubEnv("APPROVAL_PROVIDER", "telegram");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
    vi.stubEnv("TELEGRAM_LEON_CHAT_ID", "111");
    const fetch = telegramFetch();
    vi.stubGlobal("fetch", fetch);
    const { store, options } = loop(replies());
    delete options.approval;

    const report = await runTextPipeline(options);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(String(fetch.mock.calls[0]![0])).toBe("https://api.telegram.org/bottest-token/sendMessage");
    expect(sentBody(fetch).chat_id).toBe("111");
    expect(report.sent).toEqual([{ messageId: "41", draftIds: store.drafts.map((draft) => draft.id) }]);
  });

  it("is approved only by Leon's own tap on the message it sent", async () => {
    const fetch = telegramFetch();
    const approval = new TelegramApprovalAdapter({
      botToken: "test-token",
      webhookSecret: "hook-secret",
      leonChatId: "111",
      allowedUserIds: "111,222",
      fetch,
    });
    const { store, options } = loop(replies(), [CALL], { approval });
    await runTextPipeline(options);
    const markup = sentBody(fetch).reply_markup;
    const tap = (from: number) =>
      handleTelegramUpdate(
        new Request("http://localhost/api/telegram/webhook", {
          method: "POST",
          headers: { "x-telegram-bot-api-secret-token": "hook-secret" },
          body: JSON.stringify({
            callback_query: {
              id: "q1",
              from: { id: from },
              data: markup.inline_keyboard[0]![0]!.callback_data,
              message: { message_id: 41, chat: { id: from }, date: 1_797_900_000, reply_markup: markup },
            },
          }),
        }),
        { approval, stt: new FakeTranscriptionAdapter(), store, leonChatId: "111" },
      );
    vi.spyOn(console, "log").mockImplementation(() => {});

    await tap(222);
    expect(store.drafts.map((draft) => draft.status)).toEqual(["draft", "draft"]);

    await tap(111);
    expect(store.drafts.map((draft) => [draft.status, draft.approved_by])).toEqual([
      ["approved", "Leon"],
      ["approved", "Leon"],
    ]);
  });

  it("splits a long batch so each message shows its drafts whole, within Telegram's limits", async () => {
    const graded = (id: string, body: string): Graded => ({
      score: 80,
      draft: { id, take_id: "take-1", identity: "leon", platform: "linkedin", format: "text", body, ai_label_required: false, status: "draft" },
    });
    const long = ["a", "b", "c"].map((letter) => graded(`draft-${letter}`, letter.repeat(1_900)));
    const tooLong = graded("draft-huge", "h".repeat(5_000));
    const many = Array.from({ length: 100 }, (_, index) => graded(`draft-${index}`, "ok"));
    const fetch = telegramFetch();
    const approval = new TelegramApprovalAdapter({ botToken: "test-token", leonChatId: "111", fetch });

    const split = batchPrompts([...long, tooLong]);
    const crowded = batchPrompts(many);

    expect(split.tooLong).toEqual(["draft-huge"]);
    expect(split.prompts.map((prompt) => prompt.options!.map((option) => option.id))).toEqual([
      ["draft-a", "draft-b"],
      ["draft-c"],
    ]);
    expect(split.prompts[0]!.text).toContain("b".repeat(1_900));
    for (const prompt of [...split.prompts, ...crowded.prompts]) {
      expect(prompt.text.length).toBeLessThanOrEqual(4_096);
      // The adapter refuses a batch with more buttons than Telegram takes.
      await expect(approval.send(prompt)).resolves.toEqual({ messageId: "41" });
    }
    expect(crowded.prompts.flatMap((prompt) => prompt.options!)).toHaveLength(100);
    expect(new Set(split.prompts.map((prompt) => prompt.refId)).size).toBe(2);
  });
});

describe("nothing configured (Wave 3A: unset means fake)", () => {
  it("reads the fake source, asks no one and saves nothing", async () => {
    for (const name of ["SOURCE_PROVIDER", "LLM_PROVIDER", "APPROVAL_PROVIDER"]) vi.stubEnv(name, "");
    const store = createStore();

    const report = await runTextPipeline({ since: SINCE, store });

    expect(report).toEqual({ takes: [], queued: [], failed: [], skipped: [], errors: [], sent: [], unsent: [] });
    expect(store).toEqual(createStore());
  });
});
