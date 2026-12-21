import { NOTION_DATABASES, type NotionDatabaseSchema } from "./notion-databases.ts";

function describeType(property: { type: string; options?: readonly string[] }): string {
  if (property.options === undefined) return property.type;
  if (property.options.length === 0) return `${property.type} (options created on write)`;
  return `${property.type}: ${property.options.join(", ")}`;
}

/** Plain-text listing of each database's properties. Makes no Notion call. */
export function renderDryRun(databases: readonly NotionDatabaseSchema[] = NOTION_DATABASES): string {
  const lines = [
    "Notion database schemas (dry run: no Notion calls are made)",
    "",
  ];
  for (const database of databases) {
    lines.push(`${database.envVar} (${database.record})`);
    const names = Object.keys(database.properties);
    const width = Math.max(...names.map((name) => name.length));
    for (const name of names) {
      const property = database.properties[name];
      const note = property.note === undefined ? "" : `  # ${property.note}`;
      lines.push(`  ${name.padEnd(width)}  ${describeType(property)}${note}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
