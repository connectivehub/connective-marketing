# T23: A store that lasts

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T25
**Who:** Infinitary

Records sit in memory, so a restart clears them and the app shows made-up ones. Put them on Turso. Build and test against a local file; no account or key is needed.

## Files

`lib/store/` (new `database.ts`, `session.ts`, `export.ts`), `lib/history/store.ts`, `app/api/approvals/route.ts`, `app/api/telegram/webhook/route.ts`, `lib/approvals/telegram-webhook.ts`, `lib/status/handle.ts`, `lib/pipeline/`, `.env.example`, `.gitignore`, `package.json`, new `tests/store/`.

## Build

1. **One table**, made on first use:

   ```sql
   CREATE TABLE IF NOT EXISTS records (
     kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, updated_at TEXT NOT NULL,
     PRIMARY KEY (kind, id)
   )
   ```

   `kind` is the `RecordStore` list a record belongs to, and `body` is the record as JSON. A new field then needs no change to the database. There will be thousands of rows, not millions, so loading them whole is fine.
2. **Two ways in**, so the rest of the code keeps working on plain lists:
   - `readStore(): Promise<RecordStore>` returns a copy to read.
   - `changeStore(work: (store: RecordStore) => T): Promise<T>` opens a write transaction, loads, runs `work`, writes only the records that differ, and commits. `work` is not async. If the database is busy, try three times. If `work` throws, nothing is saved.
3. **Never call a model, Telegram or any other service inside `changeStore`.** Read, call, then save. Voice notes are written down before the change starts. The pipeline saves after each call or take, adding a record only if its id is still absent, so a failure half way loses little.
4. **Which database:** `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, through `@libsql/client`. The address may be a `file:` path. With neither set, development and tests keep the in-memory store with made-up records.
5. **Never show made-up records live.** When `VERCEL_ENV` is `production` and no database is set, every route that reads records answers 503 with "no database is set".
6. `importHistory` writes to `store.history` through `changeStore`.
7. `npm run store:export -- <folder>` writes one JSON file per kind, and `npm run store:import -- <folder>` reads them back. Add `/private/` to `.gitignore`; exports go there.

**Working beside Capy:** the opinion library also adds `@libsql/client` and `/private/`. Whoever merges second keeps one copy. Its tables have other names, so both can share a database.

## Watch for

`:memory:` with `@libsql/client` can open a second, empty database inside a transaction. Test on a temporary file instead.

## Done when

- A record saved, then read by a fresh client on the same file, is still there.
- Two changes made at once both land.
- A change that throws saves nothing.
- Production with no database answers 503 and shows no made-up record.
- Export, then import into an empty file, loses nothing.
- Every existing approvals, Telegram, status and pipeline test passes.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
