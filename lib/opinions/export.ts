// Leaving must be easy. Turso is free today and may not stay so, so an export
// is plain JSON any other tool can read: the takes, the positions, and which
// take sits behind which position. Vectors are left out, since they can be made
// again from the takes with scripts/opinions/embed-fixtures.ts.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TakeBankEntry } from "../schemas/types.ts";
import type { OpinionPosition, OpinionStore, PositionTake } from "./types.ts";

export interface OpinionExport {
  takes: TakeBankEntry[];
  positions: OpinionPosition[];
  links: PositionTake[];
}

export const EXPORT_FILES = ["takes.json", "positions.json", "links.json"] as const;

export async function exportOpinions(store: OpinionStore): Promise<OpinionExport> {
  const takes = await store.allTakes();
  const positions = await store.allPositions();
  const links: PositionTake[] = [];
  for (const position of positions) links.push(...(await store.takesForPosition(position.id)));
  return { takes, positions, links };
}

/** Writes takes.json, positions.json and links.json into a folder, and says which files it wrote. */
export function writeOpinionExport(exported: OpinionExport, folder: string): string[] {
  mkdirSync(folder, { recursive: true });
  const written: string[] = [];
  const files: Array<[string, unknown]> = [
    ["takes.json", exported.takes],
    ["positions.json", exported.positions],
    ["links.json", exported.links],
  ];
  for (const [name, value] of files) {
    const path = join(folder, name);
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
    written.push(path);
  }
  return written;
}
