// The map: what Leon thinks, one page, pillar by pillar, with the quotes behind
// each position and a Needs Leon section the review list fills. Markdown, so it
// opens anywhere and reads well on a phone.

import { reviewPairs, type GroupTake } from "./group.ts";
import type { OpinionPosition, OpinionStore } from "./types.ts";

const PILLAR_ORDER: Array<OpinionPosition["pillar"]> = ["market", "organisation", "upkeep", "shop", ""];

const PILLAR_TITLES: Record<string, string> = {
  market: "Market",
  organisation: "Organisation",
  upkeep: "Upkeep",
  shop: "Shop",
  "": "Not filed under a pillar yet",
};

export interface MapTake {
  id: string;
  words: string;
  date: string;
  source_ref: string;
}

export interface MapEntry {
  position: OpinionPosition;
  takes: MapTake[];
}

export interface OpinionMap {
  entries: MapEntry[];
  needsLeon: Array<{ position_id: string; newest: string; oldest: string; reason: string }>;
}

export async function buildOpinionMap(store: OpinionStore, model: string): Promise<OpinionMap> {
  const positions = await store.allPositions();
  const takes = await store.allTakes();
  const takeById = new Map(takes.map((take) => [take.id, take]));
  const entries: MapEntry[] = [];
  const groupTakes: GroupTake[] = [];

  for (const position of positions) {
    const links = await store.takesForPosition(position.id);
    const behind: MapTake[] = [];
    for (const link of links) {
      const take = takeById.get(link.take_id);
      if (!take) continue;
      behind.push({ id: take.id, words: take.words, date: take.date, source_ref: take.source_ref });
      const stored = await store.getVector("take", take.id, model);
      groupTakes.push({
        id: take.id,
        words: take.words,
        topic: take.topic,
        date: take.date,
        vector: stored?.vector ?? [],
      });
    }
    entries.push({ position, takes: behind.sort((left, right) => (left.date < right.date ? -1 : 1)) });
  }

  const clusters = entries
    .filter((entry) => entry.takes.length > 0)
    .map((entry) => ({ id: entry.position.id, members: groupTakes.filter((take) => entry.takes.some((behind) => behind.id === take.id)) }));

  return {
    entries,
    needsLeon: reviewPairs(groupTakes, clusters).map((pair) => ({
      position_id: pair.position_id,
      newest: pair.newest,
      oldest: pair.oldest,
      reason: pair.reason,
    })),
  };
}

export function renderOpinionMap(map: OpinionMap, title = "Leon's opinion map"): string {
  const lines: string[] = [`# ${title}`, ""];
  const quotes = new Map<string, MapTake>();
  for (const entry of map.entries) for (const take of entry.takes) quotes.set(take.id, take);

  for (const pillar of PILLAR_ORDER) {
    const inPillar = map.entries
      .filter((entry) => entry.position.pillar === pillar)
      .sort((left, right) => (left.position.topic < right.position.topic ? -1 : 1));
    if (inPillar.length === 0) continue;
    lines.push(`## ${PILLAR_TITLES[pillar] ?? pillar}`, "");
    for (const entry of inPillar) {
      const position = entry.position;
      lines.push(`### ${position.view}`, "");
      const matters = [
        position.status,
        position.topic,
        position.tool ? `tool: ${position.tool}` : "",
        `said ${position.first_held} to ${position.last_said}`,
      ].filter((value) => value !== "");
      lines.push(`*${matters.join(" · ")}*`, "");
      for (const take of entry.takes) {
        lines.push(`> ${take.words}`, `>`);
        lines.push(`> \`${take.date}\` · ${take.source_ref}`, "");
      }
    }
  }

  lines.push("## Needs Leon", "");
  if (map.needsLeon.length === 0) {
    lines.push("Nothing looks like a changed mind right now.", "");
  } else {
    lines.push("Pairs on one subject that may disagree. Only Leon decides; nothing here changes a position.", "");
    for (const pair of map.needsLeon) {
      const newest = quotes.get(pair.newest);
      const oldest = quotes.get(pair.oldest);
      lines.push(`- **${pair.position_id}**: ${pair.reason}`);
      if (newest) lines.push(`  - later, \`${newest.date}\`: ${newest.words}`);
      if (oldest) lines.push(`  - earlier, \`${oldest.date}\`: ${oldest.words}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
