// What the four tools here share: one file or stdin in, and exit code 2 for a wrong call.

import { readFileSync } from "node:fs";

export function refuse(message: string): never {
  console.error(message);
  process.exit(2);
}

/** The file named, or stdin for "-" or nothing. A byte-order mark is dropped. */
export function readInput(files: string[], usage: string): string {
  const [file, ...extra] = files;
  // Reading stdin from a terminal would sit there looking hung.
  if (extra.length > 0 || (file === undefined && process.stdin.isTTY)) refuse(usage);
  try {
    return readFileSync(file === undefined || file === "-" ? 0 : file, "utf8").replace(/^\uFEFF/, "");
  } catch {
    return refuse(`can't read ${file ?? "stdin"}`);
  }
}

/** A flag that must be a number above zero, or undefined when it wasn't given. */
export function positive(value: string | undefined, usage: string): number | undefined {
  if (value === undefined) return undefined;
  const number = Number(value);
  return number > 0 && Number.isFinite(number) ? number : refuse(usage);
}
