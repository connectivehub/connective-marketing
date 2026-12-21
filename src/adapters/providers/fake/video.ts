import type { VideoAdapter, VideoJob, VideoRequest } from "../../video";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

interface TrackedJob {
  job: VideoJob;
}

// Each job moves queued, then running, then done, one step per poll.
export class FakeVideoAdapter extends FakeBase implements VideoAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly jobs = new Map<string, TrackedJob>();

  async submit(req: VideoRequest): Promise<VideoJob> {
    this.enter("submit", req);
    requireSource(req);
    const jobId = `fake-video-${this.jobs.size + 1}`;
    const job: VideoJob = {
      provider: FAKE_PROVIDER,
      jobId,
      status: "queued",
      aiGenerated: req.kind !== "programmatic",
    };
    this.jobs.set(jobId, { job });
    return { ...job };
  }

  async poll(jobId: string): Promise<VideoJob> {
    this.enter("poll", jobId);
    const tracked = this.jobs.get(jobId);
    if (!tracked) throw invalidInput(`no video job with id "${jobId}"`);
    if (tracked.job.status === "queued") {
      tracked.job.status = "running";
    } else if (tracked.job.status === "running") {
      tracked.job.status = "done";
      tracked.job.media = { url: `memory://video/${jobId}.mp4`, mime: "video/mp4", kind: "video" };
    }
    return { ...tracked.job };
  }
}

// A job with nothing to render is a caller error, not an empty video.
function requireSource(req: VideoRequest): void {
  if (req.kind === "avatar" && req.avatarId === undefined && req.audio === undefined) {
    throw invalidInput("avatar video needs an avatarId or audio");
  }
  if (req.kind === "programmatic" && (req.slides?.length ?? 0) === 0 && req.script === undefined) {
    throw invalidInput("programmatic video needs slides or a script");
  }
  if (req.kind === "generative" && (req.prompt ?? "").trim() === "") {
    throw invalidInput("generative video needs a prompt");
  }
}
