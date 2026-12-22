// Rubrics by name. A new pilot adds its file here; spread DEFAULT_RUBRIC so it keeps the
// compliance and persona rules it does not mean to change.

import { DEFAULT_RUBRIC } from "./default.ts";
import type { Rubric } from "./types.ts";

export type { PersonaRules, PlatformRules, Rubric, SignalId } from "./types.ts";
export { DEFAULT_RUBRIC } from "./default.ts";
export { X_SIGNAL_TABLE } from "./x-weights.ts";

const RUBRICS: readonly Rubric[] = [DEFAULT_RUBRIC];

export function findRubric(name: string = DEFAULT_RUBRIC.name): Rubric | undefined {
  return RUBRICS.find((rubric) => rubric.name === name);
}

export function listRubrics(): Pick<Rubric, "name" | "version" | "description">[] {
  return RUBRICS.map(({ name, version, description }) => ({ name, version, description }));
}
