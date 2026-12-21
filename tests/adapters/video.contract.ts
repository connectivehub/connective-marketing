import { describe, expect, it } from "vitest";
import type { VideoAdapter, VideoJob, VideoRequest } from "../../src/adapters/video";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const AVATAR: VideoRequest = {
  kind: "avatar",
  persona: "leon",
  avatarId: "avatar-a",
  audio: { url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" },
  aspect: "9:16",
  captions: true,
};

const STATUSES: VideoJob["status"][] = ["queued", "running", "done", "failed"];

export type VideoFactory = () => VideoAdapter;

export function runVideoContract(makeAdapter: VideoFactory): void {
  describe("VideoAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("submit returns a job with an id and a documented status (T01b: long jobs are async, submit then poll)", async () => {
      const adapter = makeAdapter();
      const job = await adapter.submit(AVATAR);
      expect(job.jobId.trim().length).toBeGreaterThan(0);
      expect(job.provider).toBe(adapter.name);
      expect(STATUSES).toContain(job.status);
      expect(typeof job.aiGenerated).toBe("boolean");
    });

    it("poll drives the job to done and done carries a video MediaRef (T01b: VideoJob.media)", async () => {
      const adapter = makeAdapter();
      const submitted = await adapter.submit(AVATAR);
      let job = submitted;
      for (let attempt = 0; attempt < 10 && job.status !== "done" && job.status !== "failed"; attempt += 1) {
        job = await adapter.poll(submitted.jobId);
      }
      expect(job.status).toBe("done");
      expect(job.media).toBeDefined();
      expect(job.media!.kind).toBe("video");
      expect(job.media!.url.trim().length).toBeGreaterThan(0);
      expect(job.media!.mime.startsWith("video/")).toBe(true);
    });

    it("poll on an unchanged job is stable: done stays done (T01b: VideoJob status)", async () => {
      const adapter = makeAdapter();
      const submitted = await adapter.submit(AVATAR);
      for (let attempt = 0; attempt < 10 && (await adapter.poll(submitted.jobId)).status !== "done"; attempt += 1) {
        // poll until done
      }
      const after = await adapter.poll(submitted.jobId);
      expect(after.status).toBe("done");
      expect(after.media?.url).toBeDefined();
    });

    it("submit rejects an avatar job with no avatar or audio with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () =>
        adapter.submit({ kind: "avatar", persona: "leon", aspect: "9:16" }),
      );
    });

    it("submit rejects a generative job with no prompt with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () =>
        adapter.submit({ kind: "generative", persona: "tk_ong", aspect: "9:16" }),
      );
    });

    it("poll rejects an unknown jobId with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.poll("job-does-not-exist"));
    });
  });
}
