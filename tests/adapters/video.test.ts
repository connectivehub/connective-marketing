import { describe, expect, it } from "vitest";
import { FakeVideoAdapter } from "../../src/adapters/providers/fake/video";
import type { VideoRequest } from "../../src/adapters/video";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runVideoContract } from "./video.contract";

runVideoContract(() => new FakeVideoAdapter());

const AVATAR: VideoRequest = {
  kind: "avatar",
  persona: "leon",
  avatarId: "avatar-a",
  audio: { url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" },
  aspect: "9:16",
};

describe("fake video adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("moves a job queued, then running, then done across polls (T01b: fake video)", async () => {
    const adapter = new FakeVideoAdapter();
    const submitted = await adapter.submit(AVATAR);
    expect(submitted.status).toBe("queued");
    expect(submitted.media).toBeUndefined();

    const running = await adapter.poll(submitted.jobId);
    expect(running.status).toBe("running");
    expect(running.media).toBeUndefined();

    const done = await adapter.poll(submitted.jobId);
    expect(done.status).toBe("done");
    expect(done.media).toEqual({
      url: `memory://video/${submitted.jobId}.mp4`,
      mime: "video/mp4",
      kind: "video",
    });

    expect((await adapter.poll(submitted.jobId)).status).toBe("done");
  });

  it("numbers job ids from one and keeps each job separate (T01b: deterministic)", async () => {
    const adapter = new FakeVideoAdapter();
    const first = await adapter.submit(AVATAR);
    const second = await adapter.submit({ kind: "programmatic", persona: "groundlevel", aspect: "1:1", script: "One line." });
    expect(first.jobId).toBe("fake-video-1");
    expect(second.jobId).toBe("fake-video-2");
    expect((await adapter.poll(second.jobId)).status).toBe("running");
    expect((await adapter.poll(first.jobId)).status).toBe("running");
  });

  it("marks an avatar job as AI and a programmatic render as not (T01b: VideoJob.aiGenerated)", async () => {
    const adapter = new FakeVideoAdapter();
    expect((await adapter.submit(AVATAR)).aiGenerated).toBe(true);
    expect(
      (await adapter.submit({ kind: "programmatic", persona: "groundlevel", aspect: "1:1", script: "One line." }))
        .aiGenerated,
    ).toBe(false);
  });

  it("records submit and poll calls (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeVideoAdapter();
    const job = await adapter.submit(AVATAR);
    await adapter.poll(job.jobId);
    expect(adapter.calls.map((call) => call.method)).toEqual(["submit", "poll"]);
    expect(adapter.calls[1].input).toBe(job.jobId);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeVideoAdapter();
    adapter.failWith = { provider: "fake", code: "transient", message: "queue busy", retryable: true };
    const error = await adapterErrorFrom(() => adapter.submit(AVATAR));
    expect(error.code).toBe("transient");
    expect(error.retryable).toBe(true);
  });
});
