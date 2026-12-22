// The mine-takes step: Leon's quotes out of one call, through the cheap model. The model only
// proposes; the word-for-word, speaker and client-name rules are checked here.

import { createHash } from "node:crypto";
import { replyMismatches, type Schema } from "../../src/adapters/providers/shared/json-schema.ts";
import type { SourceDoc } from "../../src/adapters/source.ts";
import { checkClientName } from "../guardrails/checks.ts";
import { containsPhrase, tokenize } from "../guardrails/text.ts";
import type { Complete } from "../grade/layer2.ts";
import {
  IDENTITIES,
  TAKE_CATEGORIES,
  type Identity,
  type TakeBankEntry,
  type TakeCategory,
} from "../schemas/types.ts";
import { singaporeDay } from "../status/queries.ts";

// An object at the top, because Groq's JSON mode cannot answer with a bare array.
const SCHEMA: Schema = {
  type: "object",
  properties: {
    takes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          words: { type: "string" },
          topic: { type: "string" },
          stance: { type: "string" },
          identities: { type: "array", items: { type: "string", enum: [...IDENTITIES] } },
          categories: { type: "array", items: { type: "string", enum: [...TAKE_CATEGORIES] } },
        },
        // Required, so a reply that does not say is refused rather than read as "neither".
        required: ["words", "topic", "stance", "identities", "categories"],
      },
    },
  },
  required: ["takes"],
};

const REPLY_SHAPE = [
  'Reply with a JSON object whose "takes" field is that array. Give each take words, topic, stance,',
  `identities: which of ${IDENTITIES.join(", ")} it fits,`,
  `and categories: which of ${TAKE_CATEGORIES.join(", ")} apply, or [] for neither.`,
].join(" ");

interface Proposed {
  words: string;
  topic: string;
  stance: string;
  identities: Identity[];
  categories: TakeCategory[];
}

const LEON = /^leon\b/i;

/** Consecutive lines by one speaker are one turn, because a transcript splits sentences across them. */
function turnsOf({ transcript, speakers = [] }: SourceDoc): { speaker: string; text: string }[] {
  const turns: { speaker: string; text: string }[] = [];
  for (const line of transcript.split("\n")) {
    const speaker = speakers.find((name) => line.startsWith(`${name}: `)) ?? "";
    const text = speaker ? line.slice(speaker.length + 2) : line;
    const last = turns.at(-1);
    if (last?.speaker === speaker) last.text += `\n${text}`;
    else turns.push({ speaker, text });
  }
  return turns;
}

// Granola names its speakers. Notion's notes do not, so there only the wording can be checked.
function saidByLeon(doc: SourceDoc, words: string): boolean {
  const named = (doc.speakers?.length ?? 0) > 0;
  return turnsOf(doc).some(
    (turn) => (!named || LEON.test(turn.speaker)) && containsPhrase(tokenize(turn.text), words),
  );
}

export interface Mined {
  takes: TakeBankEntry[];
  /** Why each rejected proposal, or the whole reply, was not used. */
  dropped: string[];
}

export async function mineTakes(
  doc: SourceDoc,
  deps: { complete: Complete; prompt: string; blocklist: string[] },
): Promise<Mined> {
  const reply = await deps.complete({
    tier: "cheap",
    system: `${deps.prompt}\n\n${REPLY_SHAPE}`,
    prompt: doc.transcript,
    jsonSchema: SCHEMA,
  });
  // The fake returns no JSON, and only the vendor adapters check the schema themselves.
  if (reply.json === undefined) {
    return { takes: [], dropped: [`${reply.provider} returned no JSON, so no takes were mined.`] };
  }
  if (replyMismatches(SCHEMA, reply.json).length > 0) {
    return { takes: [], dropped: [`${reply.provider} returned takes in the wrong shape.`] };
  }

  const takes = new Map<string, TakeBankEntry>();
  const dropped: string[] = [];
  for (const { words, topic, stance, identities, categories } of (reply.json as { takes: Proposed[] }).takes) {
    if (!checkClientName([words, topic, stance], deps.blocklist).pass) {
      dropped.push("A proposed take named a client.");
      continue;
    }
    if (!saidByLeon(doc, words)) {
      dropped.push("A proposed take was not word for word something Leon said.");
      continue;
    }
    const key = `${doc.id}\n${tokenize(words).join(" ")}`;
    const id = `take-${createHash("sha256").update(key).digest("hex").slice(0, 12)}`;
    // A quote proposed twice keeps every mark either proposal gave it.
    const marked = [...(takes.get(id)?.categories ?? []), ...categories];
    takes.set(id, {
      id,
      words,
      speaker: "Leon",
      date: singaporeDay(Date.parse(doc.startedAt)),
      source_ref: doc.id,
      source_type: "call",
      topic,
      stance,
      // Heat is the judge's to give.
      heat: 0,
      status: "fresh",
      identities: [...new Set(identities)],
      categories: [...new Set(marked)],
    });
  }
  return { takes: [...takes.values()], dropped };
}
