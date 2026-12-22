// Intent: the Wave 3A brief, W3A-1: a reply asked for as JSON is checked against the request's
// schema on this side, over the keywords callers use, and a failure names the field.
import { describe, expect, it } from "vitest";
import {
  replyMismatches,
  unsupportedSchema,
  type Schema,
} from "../../src/adapters/providers/shared/json-schema";

// The shape of a taste verdict, with every supported keyword in it.
const VERDICT: Schema = {
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["keep", "kill"] },
    score: { type: "integer" },
    note: { type: ["string", "null"] },
    fixes: {
      type: "array",
      items: { type: "object", properties: { instruction: { type: "string" } }, required: ["instruction"] },
    },
  },
  required: ["verdict", "score"],
  additionalProperties: false,
};

describe("replyMismatches", () => {
  it.each([
    ["every field filled", { verdict: "keep", score: 7, note: "tight", fixes: [{ instruction: "Cut." }] }],
    ["only the required fields", { verdict: "kill", score: 0 }],
    ["a null where null is a listed type", { verdict: "keep", score: 1, note: null }],
  ])("accepts %s", (_what, reply) => {
    expect(replyMismatches(VERDICT, reply)).toEqual([]);
  });

  it.each<[string, unknown, string[]]>([
    ["a missing required field", { verdict: "keep" }, ["score: missing"]],
    ["a wrong type", { verdict: "keep", score: "7" }, ["score: expected integer"]],
    ["a fraction for an integer", { verdict: "keep", score: 7.5 }, ["score: expected integer"]],
    ["a value outside the enum", { verdict: "maybe", score: 1 }, ["verdict: not an allowed value"]],
    ["a type outside the list", { verdict: "keep", score: 1, note: 4 }, ["note: expected string or null"]],
    ["a fault inside an array", { verdict: "keep", score: 1, fixes: [{ instruction: "Cut." }, {}] }, ["fixes[1].instruction: missing"]],
    ["a list where an object belongs", [], ["(root): expected object"]],
    ["a property the schema refuses", { verdict: "keep", score: 1, extra: true }, ["(root): has a property the schema does not allow"]],
    [
      "a __proto__ property the schema refuses",
      JSON.parse('{"verdict":"keep","score":1,"__proto__":{}}'),
      ["(root): has a property the schema does not allow"],
    ],
  ])("reports %s", (_what, reply, mismatches) => {
    expect(replyMismatches(VERDICT, reply)).toEqual(mismatches);
  });

  // Each of these is a reply zod's fromJSONSchema lets through.
  it.each<[string, Schema, unknown, string[]]>([
    ["a required name that properties does not list", { type: "object", required: ["pass"] }, {}, ["pass: missing"]],
    ["properties beside no type", { properties: { pass: { type: "boolean" } } }, { pass: "yes" }, ["pass: expected boolean"]],
    ["items beside no type", { items: { type: "string" } }, [1], ["[0]: expected string"]],
    ["a default on a required field", { type: "object", properties: { pass: { type: "boolean", default: true } as Schema }, required: ["pass"] }, {}, ["pass: missing"]],
  ])("holds %s", (_what, schema, reply, mismatches) => {
    expect(replyMismatches(schema, reply)).toEqual(mismatches);
  });

  it("does not take an inherited name for a required field", () => {
    const schema: Schema = { type: "object", required: ["constructor"] };
    expect(replyMismatches(schema, {})).toEqual(["constructor: missing"]);
  });

  it("matches an enum of objects by value", () => {
    const schema: Schema = { enum: [{ tier: "a" }] };
    expect(replyMismatches(schema, JSON.parse('{"tier":"a"}'))).toEqual([]);
    expect(replyMismatches(schema, { tier: "b" })).toEqual(["(root): not an allowed value"]);
  });

  it("checks extra properties against a schema for them, without repeating their names", () => {
    const schema: Schema = { type: "object", additionalProperties: { type: "number" } };
    expect(replyMismatches(schema, { "a-name-from-the-model": "1" })).toEqual(["*: expected number"]);
  });
});

describe("unsupportedSchema", () => {
  it("passes a schema made of supported keywords and annotations", () => {
    expect(unsupportedSchema({ ...VERDICT, title: "Verdict", description: "The taste gate's answer." })).toBeUndefined();
  });

  it.each<[unknown, string]>([
    [{ type: "number", minimum: 0 }, 'schema uses "minimum"'],
    [{ anyOf: [{ type: "string" }] }, 'schema uses "anyOf"'],
    [{ type: "object", properties: { id: { type: "string", pattern: "^a" } } }, 'schema.properties.id uses "pattern"'],
    [{ type: "array", items: { type: "string", maxLength: 3 } }, 'schema.items uses "maxLength"'],
    [{ type: "array", items: [{ type: "string" }] }, "schema.items is not a schema object"],
    [{ type: "strin" }, "schema.type names no JSON type"],
    [{ type: "object", required: "pass" }, "schema.required is not a list of names"],
  ])("names what %j asks for that is not checked", (schema, problem) => {
    expect(unsupportedSchema(schema)).toBe(problem);
  });
});
