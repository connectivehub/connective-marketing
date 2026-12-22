import { describe, expect, it } from "vitest";
import { FakeSourceAdapter } from "../../src/adapters/providers/fake/source";
import type { AdapterError } from "../../src/adapters/types";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runSourceContract } from "./source.contract";

runSourceContract((notes) => new FakeSourceAdapter(notes));

const NOTE = {
  id: "note-1",
  startedAt: "2026-01-10T09:00:00.000Z",
  title: "[use] Weekly planning call",
  transcript: "speaker-a: we agreed to publish two posts a week.",
};

describe("fake source adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("records every call with its input (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeSourceAdapter([NOTE]);
    await adapter.listSince("2026-01-01T00:00:00.000Z");
    await adapter.get("note-1");
    expect(adapter.calls).toEqual([
      { method: "listSince", input: "2026-01-01T00:00:00.000Z" },
      { method: "get", input: "note-1" },
    ]);
  });

  it("is seeded with fixture docs and returns a copy-free read of them (T01b: can be seeded with fixture data)", async () => {
    const adapter = new FakeSourceAdapter([NOTE]);
    const doc = { ...NOTE, title: "Weekly planning call", usable: true, offRecord: false };
    expect(await adapter.get("note-1")).toEqual(doc);
    expect(await adapter.listSince("2026-01-01T00:00:00.000Z")).toEqual([doc]);
  });

  it("gives an empty list when seeded with nothing (T01b: can be seeded with fixture data)", async () => {
    expect(await new FakeSourceAdapter().listSince("2026-01-01T00:00:00.000Z")).toEqual([]);
  });

  it("fails with the seeded AdapterError, transients retryable and auth not (T01b: can be told to fail with a given AdapterError)", async () => {
    const transient: AdapterError = {
      provider: "fake",
      code: "transient",
      message: "upstream hiccup",
      retryable: true,
    };
    const adapter = new FakeSourceAdapter([NOTE]);
    adapter.failWith = transient;
    expect(await adapterErrorFrom(() => adapter.listSince("2026-01-01T00:00:00.000Z"))).toEqual(transient);

    const auth: AdapterError = { provider: "fake", code: "auth", message: "bad token", retryable: false };
    adapter.failWith = auth;
    expect(await adapterErrorFrom(() => adapter.get("note-1"))).toEqual(auth);
  });

  it("is deterministic: two adapters seeded alike answer alike (T01b: deterministic)", async () => {
    const first = new FakeSourceAdapter([NOTE]);
    const second = new FakeSourceAdapter([NOTE]);
    expect(await second.get("note-1")).toEqual(await first.get("note-1"));
    expect(await second.listSince("2026-01-01T00:00:00.000Z")).toEqual(
      await first.listSince("2026-01-01T00:00:00.000Z"),
    );
  });
});
