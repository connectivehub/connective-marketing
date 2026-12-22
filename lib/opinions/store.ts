// One opinion store, on a local SQLite file through @libsql/client. The
// address passed to createOpinionStore is the only thing that changes when the
// library moves to Turso, which speaks the same SQL, so nothing outside this
// file may know which database it is talking to.

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client, type Row } from "@libsql/client";
import type {
  Identity,
  TakeBankEntry,
  TakeCategory,
  TakeSourceType,
  TakeStatus,
} from "../schemas/types.ts";
import { POSITION_PILLARS, POSITION_STATUSES, VECTOR_TARGETS } from "./types.ts";
import type {
  OpinionPosition,
  OpinionStore,
  OpinionVector,
  PositionTake,
  VectorTarget,
} from "./types.ts";

/** The address the finished library uses: a file under /private/, never git. */
export const OPINION_DB_ADDRESS = "file:./private/opinions.db";

/** The columns a take has by name. Anything else a take arrives with is kept whole in `extra`. */
const TAKE_COLUMNS = [
  "id",
  "words",
  "speaker",
  "date",
  "source_ref",
  "source_type",
  "topic",
  "stance",
  "heat",
  "status",
  "kill_reason",
  "replaces",
  "identities",
  "categories",
] as const;

const SCHEMA = [
  `create table if not exists takes (
    id text primary key,
    words text not null,
    speaker text not null,
    date text not null,
    source_ref text not null,
    source_type text not null,
    topic text not null,
    stance text not null,
    heat integer not null,
    status text not null,
    kill_reason text,
    replaces text,
    identities text not null,
    categories text not null,
    extra text not null default '{}'
  )`,
  `create table if not exists positions (
    id text primary key,
    pillar text not null default '',
    topic text not null,
    tool text,
    view text not null,
    owner_version text,
    status text not null,
    first_held text not null,
    last_said text not null,
    recheck_on text,
    replaces text
  )`,
  `create table if not exists position_takes (
    position_id text not null,
    take_id text not null,
    closeness real not null,
    primary key (position_id, take_id)
  )`,
  `create table if not exists vectors (
    target text not null,
    target_id text not null,
    model text not null,
    size integer not null,
    vector text not null,
    primary key (target, target_id, model)
  )`,
  `create index if not exists position_takes_take on position_takes (take_id)`,
  `create index if not exists vectors_target on vectors (target, model)`,
];

function text(value: unknown): string {
  return typeof value === "string" ? value : value === null || value === undefined ? "" : String(value);
}

function optionalText(value: unknown): string | undefined {
  return value === null || value === undefined ? undefined : String(value);
}

function takeFields(take: TakeBankEntry): {
  row: Record<string, string | number | null>;
  extra: Record<string, unknown>;
} {
  const source = take as TakeBankEntry & Record<string, unknown>;
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (!(TAKE_COLUMNS as readonly string[]).includes(key)) extra[key] = value;
  }
  return {
    row: {
      id: take.id,
      words: take.words,
      speaker: take.speaker,
      date: take.date,
      source_ref: take.source_ref,
      source_type: take.source_type,
      topic: take.topic,
      stance: take.stance,
      heat: take.heat,
      status: take.status,
      kill_reason: take.kill_reason ?? null,
      replaces: take.replaces ?? null,
      identities: JSON.stringify(take.identities ?? []),
      categories: JSON.stringify(take.categories ?? []),
    },
    extra,
  };
}

function takeFromRow(row: Row): TakeBankEntry {
  const extra = JSON.parse(text(row.extra) || "{}") as Record<string, unknown>;
  return {
    id: text(row.id),
    words: text(row.words),
    speaker: text(row.speaker) as TakeBankEntry["speaker"],
    date: text(row.date),
    source_ref: text(row.source_ref),
    source_type: text(row.source_type) as TakeSourceType,
    topic: text(row.topic),
    stance: text(row.stance),
    heat: Number(row.heat),
    status: text(row.status) as TakeStatus,
    kill_reason: optionalText(row.kill_reason),
    replaces: optionalText(row.replaces),
    identities: JSON.parse(text(row.identities) || "[]") as Identity[],
    categories: JSON.parse(text(row.categories) || "[]") as TakeCategory[],
    ...extra,
  };
}

function positionFromRow(row: Row): OpinionPosition {
  return {
    id: text(row.id),
    pillar: text(row.pillar) as OpinionPosition["pillar"],
    topic: text(row.topic),
    tool: optionalText(row.tool),
    view: text(row.view),
    owner_version: optionalText(row.owner_version),
    status: text(row.status) as OpinionPosition["status"],
    first_held: text(row.first_held),
    last_said: text(row.last_said),
    recheck_on: optionalText(row.recheck_on),
    replaces: optionalText(row.replaces),
  };
}

function checkPosition(position: OpinionPosition): void {
  if (position.id.trim() === "") throw new Error("A position needs an id.");
  if (position.view.trim() === "") throw new Error(`Position ${position.id} needs a view.`);
  if (position.pillar !== "" && !POSITION_PILLARS.includes(position.pillar)) {
    throw new Error(`Position ${position.id} has an unknown pillar: ${position.pillar}`);
  }
  if (!POSITION_STATUSES.includes(position.status)) {
    throw new Error(`Position ${position.id} has an unknown status: ${position.status}`);
  }
}

/** A file: address needs its folder to exist before SQLite can make the file. */
function prepareFolder(address: string): void {
  if (!address.startsWith("file:")) return;
  let path = decodeURIComponent(address.slice("file:".length));
  if (path.startsWith("//")) path = path.slice(2);
  else if (path.startsWith("/") && /^\/[A-Za-z]:/.test(path)) path = path.slice(1);
  if (path === "" || path.startsWith(":memory:")) return;
  mkdirSync(dirname(path), { recursive: true });
}

class SqliteOpinionStore implements OpinionStore {
  private readonly client: Client;
  private ready = false;

  constructor(address: string) {
    if (address.trim() === "") throw new Error("The store needs an address such as file:./private/opinions.db");
    prepareFolder(address);
    this.client = createClient({ url: address });
  }

  async init(): Promise<void> {
    if (this.ready) return;
    for (const statement of SCHEMA) await this.client.execute(statement);
    this.ready = true;
  }

  async saveTake(take: TakeBankEntry): Promise<void> {
    await this.init();
    const { row, extra } = takeFields(take);
    await this.client.execute({
      sql: `insert into takes (id, words, speaker, date, source_ref, source_type, topic, stance, heat, status, kill_reason, replaces, identities, categories, extra)
        values (:id, :words, :speaker, :date, :source_ref, :source_type, :topic, :stance, :heat, :status, :kill_reason, :replaces, :identities, :categories, :extra)
        on conflict (id) do update set
          words = excluded.words,
          speaker = excluded.speaker,
          date = excluded.date,
          source_ref = excluded.source_ref,
          source_type = excluded.source_type,
          topic = excluded.topic,
          stance = excluded.stance,
          heat = excluded.heat,
          status = excluded.status,
          kill_reason = excluded.kill_reason,
          replaces = excluded.replaces,
          identities = excluded.identities,
          categories = excluded.categories,
          extra = excluded.extra`,
      args: { ...row, extra: JSON.stringify(extra) },
    });
  }

  async getTake(id: string): Promise<TakeBankEntry | null> {
    await this.init();
    const result = await this.client.execute({ sql: "select * from takes where id = ?", args: [id] });
    return result.rows.length === 0 ? null : takeFromRow(result.rows[0]);
  }

  async allTakes(): Promise<TakeBankEntry[]> {
    await this.init();
    const result = await this.client.execute("select * from takes order by id");
    return result.rows.map(takeFromRow);
  }

  async countTakes(): Promise<number> {
    await this.init();
    const result = await this.client.execute("select count(*) as total from takes");
    return Number(result.rows[0].total);
  }

  async savePosition(position: OpinionPosition, options: { restore?: boolean } = {}): Promise<void> {
    await this.init();
    checkPosition(position);
    const existing = await this.getPosition(position.id);
    if (!existing && position.status !== "proposed" && options.restore !== true) {
      throw new Error(`New position ${position.id} must start proposed, not ${position.status}.`);
    }
    await this.client.execute({
      sql: `insert into positions (id, pillar, topic, tool, view, owner_version, status, first_held, last_said, recheck_on, replaces)
        values (:id, :pillar, :topic, :tool, :view, :owner_version, :status, :first_held, :last_said, :recheck_on, :replaces)
        on conflict (id) do update set
          pillar = excluded.pillar,
          topic = excluded.topic,
          tool = excluded.tool,
          view = excluded.view,
          owner_version = excluded.owner_version,
          status = excluded.status,
          first_held = excluded.first_held,
          last_said = excluded.last_said,
          recheck_on = excluded.recheck_on,
          replaces = excluded.replaces`,
      args: {
        id: position.id,
        pillar: position.pillar,
        topic: position.topic,
        tool: position.tool ?? null,
        view: position.view,
        owner_version: position.owner_version ?? null,
        status: existing || options.restore ? position.status : "proposed",
        first_held: position.first_held,
        last_said: position.last_said,
        recheck_on: position.recheck_on ?? null,
        replaces: position.replaces ?? null,
      },
    });
  }

  async getPosition(id: string): Promise<OpinionPosition | null> {
    await this.init();
    const result = await this.client.execute({ sql: "select * from positions where id = ?", args: [id] });
    return result.rows.length === 0 ? null : positionFromRow(result.rows[0]);
  }

  async allPositions(): Promise<OpinionPosition[]> {
    await this.init();
    const result = await this.client.execute("select * from positions order by id");
    return result.rows.map(positionFromRow);
  }

  async linkTake(positionId: string, takeId: string, closeness: number): Promise<void> {
    await this.init();
    if (!Number.isFinite(closeness) || closeness < 0 || closeness > 1) {
      throw new Error(`Closeness must be between 0 and 1, got ${closeness}.`);
    }
    await this.client.execute({
      sql: `insert into position_takes (position_id, take_id, closeness) values (?, ?, ?)
        on conflict (position_id, take_id) do update set closeness = excluded.closeness`,
      args: [positionId, takeId, closeness],
    });
  }

  async takesForPosition(positionId: string): Promise<PositionTake[]> {
    await this.init();
    const result = await this.client.execute({
      sql: "select position_id, take_id, closeness from position_takes where position_id = ? order by closeness desc, take_id",
      args: [positionId],
    });
    return result.rows.map((row) => ({
      position_id: text(row.position_id),
      take_id: text(row.take_id),
      closeness: Number(row.closeness),
    }));
  }

  async saveVector(vector: OpinionVector): Promise<void> {
    await this.init();
    if (!VECTOR_TARGETS.includes(vector.target)) {
      throw new Error(`A vector is for a take or a position, not ${vector.target}`);
    }
    if (vector.model.trim() === "") throw new Error("A vector needs the name of the model that made it.");
    if (vector.vector.length !== vector.size) {
      throw new Error(`Vector ${vector.target_id} says ${vector.size} numbers but holds ${vector.vector.length}.`);
    }
    await this.client.execute({
      sql: `insert into vectors (target, target_id, model, size, vector) values (?, ?, ?, ?, ?)
        on conflict (target, target_id, model) do update set size = excluded.size, vector = excluded.vector`,
      args: [vector.target, vector.target_id, vector.model, vector.size, JSON.stringify(vector.vector)],
    });
  }

  async getVector(target: VectorTarget, targetId: string, model: string): Promise<OpinionVector | null> {
    await this.init();
    const result = await this.client.execute({
      sql: "select * from vectors where target = ? and target_id = ? and model = ?",
      args: [target, targetId, model],
    });
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      target: text(row.target) as VectorTarget,
      target_id: text(row.target_id),
      model: text(row.model),
      size: Number(row.size),
      vector: JSON.parse(text(row.vector)) as number[],
    };
  }

  async countVectors(target: VectorTarget): Promise<number> {
    await this.init();
    const result = await this.client.execute({
      sql: "select count(*) as total from vectors where target = ?",
      args: [target],
    });
    return Number(result.rows[0].total);
  }

  close(): void {
    this.client.close();
  }
}

/** The only door to a store: pass the address, and the database stays behind it. */
export function createOpinionStore(address: string = OPINION_DB_ADDRESS): OpinionStore {
  return new SqliteOpinionStore(address);
}
