// Checks a vendor's JSON reply against the schema the caller asked for. Hand-written because
// zod's fromJSONSchema passes replies a schema forbids: it ignores `required` for a key outside
// `properties`, and ignores `properties` and `items` beside no `type`.
import { isDeepStrictEqual } from "node:util";

const TYPES = ["object", "array", "string", "number", "integer", "boolean", "null"] as const;
type TypeName = (typeof TYPES)[number];

export interface Schema {
  type?: TypeName | TypeName[];
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
  additionalProperties?: boolean | Schema;
}

// Keywords that describe a value without constraining it.
const ANNOTATIONS = new Set(["$schema", "$id", "$comment", "title", "description", "default", "examples"]);

/**
 * The first place the schema asks for something `replyMismatches` does not check, or undefined.
 * Such a schema is refused, so no caller believes a rule holds that nothing enforced.
 */
export function unsupportedSchema(schema: unknown, at = "schema"): string | undefined {
  if (!isObject(schema)) return `${at} is not a schema object`;
  for (const [keyword, rule] of Object.entries(schema)) {
    if (rule === undefined || ANNOTATIONS.has(keyword)) continue;
    const here = `${at}.${keyword}`;
    if (keyword === "type") {
      const names: unknown[] = Array.isArray(rule) ? rule : [rule];
      if (!names.every((name) => TYPES.includes(name as TypeName))) return `${here} names no JSON type`;
    } else if (keyword === "enum") {
      if (!Array.isArray(rule)) return `${here} is not a list`;
    } else if (keyword === "required") {
      if (!Array.isArray(rule) || !rule.every((name) => typeof name === "string")) {
        return `${here} is not a list of names`;
      }
    } else if (keyword === "properties") {
      if (!isObject(rule)) return `${here} is not an object`;
      for (const [name, sub] of Object.entries(rule)) {
        const found = unsupportedSchema(sub, `${here}.${name}`);
        if (found) return found;
      }
    } else if (keyword === "items" || (keyword === "additionalProperties" && typeof rule !== "boolean")) {
      const found = unsupportedSchema(rule, here);
      if (found) return found;
    } else if (keyword !== "additionalProperties") {
      return `${at} uses "${keyword}"`;
    }
  }
  return undefined;
}

/**
 * Each place the value breaks the schema, as `field: rule`. A path holds only names the schema
 * declares and array positions, so nothing the vendor wrote reaches an error message.
 */
export function replyMismatches(schema: Schema, value: unknown, path = ""): string[] {
  const here = path || "(root)";
  if (schema.type !== undefined) {
    const names = [schema.type].flat();
    if (!names.some((name) => isType(value, name))) return [`${here}: expected ${names.join(" or ")}`];
  }
  if (schema.enum && !schema.enum.some((allowed) => isDeepStrictEqual(allowed, value))) {
    return [`${here}: not an allowed value`];
  }
  if (Array.isArray(value)) {
    const { items } = schema;
    if (!items) return [];
    return value.flatMap((item, index) => replyMismatches(items, item, `${path}[${index}]`));
  }
  if (!isObject(value)) return [];

  const properties = schema.properties ?? {};
  const extra = schema.additionalProperties;
  const child = (name: string) => (path ? `${path}.${name}` : name);
  const found = (schema.required ?? [])
    .filter((name) => !Object.hasOwn(value, name))
    .map((name) => `${child(name)}: missing`);
  let refused = false;
  for (const [key, item] of Object.entries(value)) {
    if (Object.hasOwn(properties, key)) {
      found.push(...replyMismatches(properties[key], item, child(key)));
    } else if (extra === false) {
      refused = true;
    } else if (typeof extra === "object") {
      found.push(...replyMismatches(extra, item, child("*")));
    }
  }
  if (refused) found.push(`${here}: has a property the schema does not allow`);
  return found;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isType(value: unknown, name: TypeName): boolean {
  if (name === "object") return isObject(value);
  if (name === "array") return Array.isArray(value);
  if (name === "integer") return Number.isInteger(value);
  if (name === "null") return value === null;
  return typeof value === name;
}
