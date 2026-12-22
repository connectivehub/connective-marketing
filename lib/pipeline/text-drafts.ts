// The text loop never approves or publishes: a draft enters the queue as "draft", and only
// decideDraft changes that. Every provider left unset is a fake, so it then calls nothing outside.
//
// Running it again over the same calls adds nothing twice: a call with takes is not mined
// again, and a draft that exists is not written again. A call that failed part way is finished.
// A draft held for a category is graded again, and queued once it passes.

import { readFileSync } from "node:fs";
import path from "node:path";
import type { ApprovalAdapter } from "../../src/adapters/approval.ts";
import { getAdapters } from "../../src/adapters/registry.ts";
import type { SourceAdapter, SourceDoc } from "../../src/adapters/source.ts";
import { AdapterException } from "../../src/adapters/types.ts";
import { gradeContent, type HardFail } from "../grade/index.ts";
import type { Complete } from "../grade/layer2.ts";
import { TK_ONG_PILOT_1 } from "../grade/rubrics/index.ts";
import { loadGuardrailConfig, type GuardrailConfig } from "../guardrails/index.ts";
import { checkForRepeat } from "../history/repeat-check.ts";
import { complete as completeCheap, completeDraft as completeDrafting } from "../llm.ts";
import type { Draft, Identity, Platform, TakeBankEntry } from "../schemas/types.ts";
import { createSkillLoader, type SkillLoader } from "../skills/loader.ts";
import { captureSources, listCalls } from "../sources/capture.ts";
import { onlyUsable } from "../sources/only-usable.ts";
import { WITHHELD, withClientNamesWithheld } from "../status/withheld.ts";
import { getStore, type RecordStore } from "../store/index.ts";
import { batchPrompts, type Graded } from "./approval-prompts.ts";
import { TEXT_PLATFORMS, writeDraft } from "./draft.ts";
import { mineTakes } from "./mine.ts";

export interface TextPipelineOptions {
  /** Read calls that started at or after this instant, ISO 8601. */
  since: string;
  source?: SourceAdapter;
  approval?: ApprovalAdapter;
  store?: RecordStore;
  guardrails?: GuardrailConfig;
  skills?: SkillLoader;
  /** The mining model. */
  complete?: Complete;
  /** The drafting model. */
  completeDraft?: Complete;
  /** TK Ong's page bio. Without one that says he is fictional, every TK Ong draft is held. */
  tkOngBio?: string;
}

/** A call, take or draft, and why nothing came of it. */
export interface Note {
  ref: string;
  reason: string;
}

export interface TextPipelineReport {
  /** Takes mined in this run. */
  takes: TakeBankEntry[];
  /** Drafts that started waiting for Leon in this run: new ones, and held ones now released. */
  queued: Graded[];
  /** New drafts the grader hard failed, saved as "failed" and never sent. */
  failed: { draft: Draft; hardFails: HardFail[] }[];
  /** Left out on purpose. */
  skipped: Note[];
  /** Model calls that failed. Running again retries them. */
  errors: Note[];
  /** Approval prompts that went out. */
  sent: { messageId: string; draftIds: string[] }[];
  /** Queued drafts no prompt reached. They wait on the approvals page. */
  unsent: { draftIds: string[]; reason: string }[];
}

function adapterReason(error: unknown): string {
  // Anything else is a bug and has to surface.
  if (!(error instanceof AdapterException)) throw error;
  return `${error.error.provider} ${error.error.code}: ${error.message}`;
}

const failureReason = (hardFails: readonly HardFail[]): string =>
  hardFails.map(({ check, reason }) => `${check}: ${reason}`).join("; ");

// Leon may have killed or used a take since an earlier run.
const isOpen = (take: TakeBankEntry): boolean => take.status === "fresh" || take.status === "kept";

export async function runTextPipeline(options: TextPipelineOptions): Promise<TextPipelineReport> {
  const adapters = getAdapters();
  const {
    source = adapters.source,
    approval = adapters.approval,
    store = getStore(),
    guardrails = loadGuardrailConfig(process.env),
    skills = createSkillLoader(),
    complete = completeCheap,
    completeDraft = completeDrafting,
  } = options;
  const report: TextPipelineReport = {
    takes: [],
    queued: [],
    failed: [],
    skipped: [],
    errors: [],
    sent: [],
    unsent: [],
  };
  const blocklist = guardrails.clientBlocklist;
  const minePrompt = readFileSync(path.join(skills.root, "prompts", "mine-takes.md"), "utf8");

  async function takesFrom(doc: SourceDoc): Promise<TakeBankEntry[]> {
    const saved = store.takes.filter((take) => take.source_type === "call" && take.source_ref === doc.id);
    if (saved.length > 0) return saved;
    try {
      const mined = await mineTakes(doc, { complete, prompt: minePrompt, blocklist });
      report.skipped.push(...mined.dropped.map((reason) => ({ ref: doc.id, reason })));
      report.takes.push(...mined.takes);
      store.takes.push(...mined.takes);
      return mined.takes;
    } catch (error) {
      report.errors.push({ ref: doc.id, reason: adapterReason(error) });
      return [];
    }
  }

  function grade(take: TakeBankEntry, identity: Identity, platform: Platform, text: string) {
    return gradeContent(
      {
        text,
        platform,
        identity,
        topic: take.topic,
        history: store.history,
        ...(identity === "tk_ong"
          ? {
              rubric: TK_ONG_PILOT_1.name,
              bio: options.tkOngBio,
              isPolicyPost: take.categories.includes("policy"),
              isDivisive: take.categories.includes("divisive"),
            }
          : {}),
      },
      { guardrails },
    ).layer1;
  }

  // Taking a category out of the pilot rubric is how it is approved. The record of a draft that
  // still fails is left alone, because its blocked_category reason is what marks it as held.
  function releaseHeld(): void {
    for (const held of store.drafts) {
      if (held.status !== "failed" || !held.error?.includes("blocked_category: ")) continue;
      // A draft that named a client kept none of its words, so there is nothing left to grade.
      if (held.body === WITHHELD) continue;
      const take = store.takes.find((candidate) => candidate.id === held.take_id);
      if (take === undefined || !isOpen(take)) continue;
      const { passed, score, hardFails } = grade(take, held.identity, held.platform, held.body);
      if (hardFails.some(({ check }) => check === "blocked_category")) continue;
      const repeat = checkForRepeat({ text: take.words, topic: take.topic }, store.history);
      if (passed && repeat.pass) {
        held.status = "draft";
        delete held.error;
        report.queued.push({ draft: held, score });
      } else {
        const why = repeat.pass ? failureReason(hardFails) : repeat.reason;
        report.skipped.push({ ref: held.id, reason: `Still held. ${why}` });
      }
    }
  }

  async function draft(take: TakeBankEntry, identity: Identity, platform: Platform): Promise<void> {
    const id = `${take.id.replace(/^take-/, "draft-")}-${identity}-${platform}`;
    if (store.drafts.some((existing) => existing.id === id)) return;

    let body: string | undefined;
    try {
      body = await writeDraft(take, identity, platform, { complete: completeDraft, skills });
    } catch (error) {
      report.errors.push({ ref: id, reason: adapterReason(error) });
      return;
    }
    if (body === undefined) {
      report.errors.push({ ref: id, reason: "The model wrote no post." });
      return;
    }

    const layer1 = grade(take, identity, platform, body);
    const record: Draft = {
      id,
      take_id: take.id,
      identity,
      platform,
      format: "text",
      body,
      ai_label_required: false,
      status: "draft",
    };
    if (layer1.passed) {
      report.queued.push({ draft: record, score: layer1.score });
    } else {
      record.status = "failed";
      record.body = withClientNamesWithheld(body, blocklist);
      record.error = failureReason(layer1.hardFails);
      report.failed.push({ draft: record, hardFails: layer1.hardFails });
    }
    store.drafts.push(record);
  }

  const docs = await listCalls(source, options.since, blocklist);
  const known = new Map(store.sources.map((record) => [record.meeting_id, record]));
  for (const record of captureSources(known, docs).values()) {
    if (known.has(record.meeting_id)) continue;
    store.sources.push({ ...record, title: withClientNamesWithheld(record.title, blocklist) });
  }

  // Every held draft in the store, however old its call: `since` only bounds the reading.
  releaseHeld();

  for (const doc of onlyUsable(docs)) {
    for (const take of await takesFrom(doc)) {
      if (!isOpen(take)) continue;
      const repeat = checkForRepeat({ text: take.words, topic: take.topic }, store.history);
      if (!repeat.pass) {
        report.skipped.push({ ref: take.id, reason: repeat.reason });
        continue;
      }
      for (const identity of take.identities) {
        for (const platform of TEXT_PLATFORMS[identity]) await draft(take, identity, platform);
      }
    }
  }

  const { prompts, tooLong } = batchPrompts(report.queued);
  if (tooLong.length > 0) {
    report.unsent.push({ draftIds: tooLong, reason: "Too long to show whole in one message." });
  }
  for (const prompt of prompts) {
    const draftIds = prompt.options!.map((option) => option.id);
    try {
      const { messageId } = await approval.send(prompt);
      report.sent.push({ messageId, draftIds });
    } catch (error) {
      report.unsent.push({ draftIds, reason: adapterReason(error) });
    }
  }
  return report;
}
