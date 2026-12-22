// The produce step: one post per identity and channel from one take, written by the drafting
// model from the produce skill and that identity's own files.

import path from "node:path";
import type { Identity, Platform, TakeBankEntry } from "../schemas/types.ts";
import type { SkillLoader } from "../skills/loader.ts";
import type { Complete } from "../grade/layer2.ts";

// The text channels of each identity, from skills/produce/SKILL.md. Connective Labs' YouTube
// Shorts is video only, so it gets no text draft.
export const TEXT_PLATFORMS: Record<Identity, readonly Platform[]> = {
  leon: ["linkedin", "x"],
  connective_labs: ["instagram", "facebook"],
  tk_ong: ["instagram", "threads", "facebook", "x"],
};

const SCHEMA = { type: "object", properties: { body: { type: "string" } }, required: ["body"] };

function systemPrompt(skills: SkillLoader, identity: Identity, platform: Platform): string {
  const { skill, bibles, files } = skills.resolve("produce", identity);
  const folder = path.posix.dirname(bibles[0]!.path);
  const wanted = ["bible.md", "language.md", "voice.md", `platforms/${platform}.md`];
  return [
    `Write one ${platform} post for the identity "${identity}" from one take in Leon's words.`,
    "Keep his meaning. Do not invent a claim, number, person or company.",
    'Reply with a JSON object whose "body" field is the post exactly as it would be published.',
    skill.body,
    ...wanted.flatMap((name) => files.filter((file) => file.path === `${folder}/${name}`).map((file) => file.body)),
  ].join("\n\n");
}

/** The post text, or undefined when the model gave none. */
export async function writeDraft(
  take: TakeBankEntry,
  identity: Identity,
  platform: Platform,
  deps: { complete: Complete; skills: SkillLoader },
): Promise<string | undefined> {
  const reply = await deps.complete({
    tier: "cheap",
    system: systemPrompt(deps.skills, identity, platform),
    prompt: `Take, in Leon's words: ${take.words}\nTopic: ${take.topic}\nStance: ${take.stance}`,
    jsonSchema: SCHEMA,
  });
  const body = (reply.json as { body?: unknown } | undefined)?.body;
  return typeof body === "string" && body.trim() !== "" ? body.trim() : undefined;
}
