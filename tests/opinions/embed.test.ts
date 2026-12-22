import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createFakeEmbedder, FAKE_SIZE } from "../../lib/opinions/embed/fake.ts";
import { createLocalEmbedder, LOCAL_MODEL, LOCAL_SIZE } from "../../lib/opinions/embed/local.ts";
import { withPrefix } from "../../lib/opinions/embed/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

// Nothing here downloads the model: the scoring reads vectors.json, which
// scripts/opinions/embed-fixtures.ts made once, and the unit tests use the fake.

interface Question {
  id: string;
  position: string;
  words: string;
}

interface Vectors {
  model: string;
  size: number;
  rounded: number;
  takes: Record<string, number[]>;
  questions: Record<string, number[]>;
}

const fixture = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;

const takes = fixture<TakeBankEntry[]>("takes.json");
const questions = fixture<Question[]>("questions.json");
const vectors = fixture<Vectors>("vectors.json");

describe("the fake embedder", () => {
  it("gives the same text the same vector and keeps different text apart", async () => {
    const embedder = createFakeEmbedder();
    const [first, again, other] = await embedder.embed(
      ["Show me the hours back first.", "Show me the hours back first.", "Thirty days to pay is thirty days of our money."],
      "passage",
    );
    expect(first).toEqual(again);
    expect(first).not.toEqual(other);
    expect(first).toHaveLength(FAKE_SIZE);
    expect(embedder.size).toBe(FAKE_SIZE);
  });

  it("separates a question from the same words said as a take", async () => {
    const embedder = createFakeEmbedder();
    const [asQuery] = await embedder.embed(["should I pay for this tool"], "query");
    const [asPassage] = await embedder.embed(["should I pay for this tool"], "passage");
    expect(asQuery).not.toEqual(asPassage);
  });

  it("returns one vector per text, and none for none", async () => {
    const embedder = createFakeEmbedder();
    expect(await embedder.embed([], "query")).toEqual([]);
    expect(await embedder.embed(["a", "b", "c"], "query")).toHaveLength(3);
  });
});

describe("the prefix E5 expects", () => {
  it("puts the side of the comparison in front of the text", () => {
    expect(withPrefix("should I pay for this tool", "query")).toBe("query: should I pay for this tool");
    expect(withPrefix("If the tool saves nobody an hour", "passage")).toBe("passage: If the tool saves nobody an hour");
  });
});

describe("the local embedder", () => {
  it("names its model and size without loading it", async () => {
    const embedder = createLocalEmbedder();
    expect(embedder.model).toBe(LOCAL_MODEL);
    expect(embedder.model).toBe("Xenova/multilingual-e5-small");
    expect(embedder.size).toBe(LOCAL_SIZE);
    expect(await embedder.embed([], "query")).toEqual([]);
  });
});

describe("the fixture vectors", () => {
  it("were made by the local model and say so", () => {
    expect(vectors.model).toBe(LOCAL_MODEL);
    expect(vectors.size).toBe(LOCAL_SIZE);
    expect(vectors.rounded).toBe(5);
  });

  it("cover every take and every question, one vector each", () => {
    expect(Object.keys(vectors.takes).sort()).toEqual(takes.map((take) => take.id).sort());
    expect(Object.keys(vectors.questions).sort()).toEqual(questions.map((question) => question.id).sort());
  });

  it("hold the right number of numbers, rounded to five places", () => {
    const wrong: string[] = [];
    for (const [id, vector] of Object.entries({ ...vectors.takes, ...vectors.questions })) {
      if (vector.length !== LOCAL_SIZE) wrong.push(`${id}: ${vector.length} numbers`);
      for (const value of vector) {
        if (!Number.isFinite(value) || Math.abs(value) > 1 || value !== Number(value.toFixed(5))) {
          wrong.push(`${id}: ${value}`);
          break;
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
