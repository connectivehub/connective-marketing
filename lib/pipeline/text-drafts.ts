// The text loop never approves or publishes: a draft enters the queue as "draft", and only
// decideDraft changes that. Every provider left unset is a fake, so it then calls nothing outside.
//
// Running it again over the same calls adds nothing twice: a call with takes is not mined
// again, and a draft that exists is not written again. A call that failed part way is finished.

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
import { withClientNamesWithheld } from "../status/withheld.ts";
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
  /** New drafts waiting for Leon. */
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

    const { layer1 } = gradeContent(
      {
        text: body,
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
    );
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
      record.error = layer1.hardFails.map(({ check, reason }) => `${check}: ${reason}`).join("; ");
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

  for (const doc of onlyUsable(docs)) {
    for (const take of await takesFrom(doc)) {
      // Leon may have killed or used it since an earlier run.
      if (take.status !== "fresh" && take.status !== "kept") continue;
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
