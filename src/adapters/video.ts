import type { AdapterError, MediaRef, Persona } from "./types";

// Avatar, programmatic and generative video. Long jobs are async: submit, then poll.
export interface VideoRequest {
  kind: "avatar" | "programmatic" | "generative";
  persona: Persona;
  audio?: MediaRef;
  avatarId?: string;
  script?: string;
  slides?: MediaRef[];
  prompt?: string;
  aspect: "9:16" | "1:1" | "4:5";
  captions?: boolean;
}

export interface VideoJob {
  provider: string;
  jobId: string;
  status: "queued" | "running" | "done" | "failed";
  media?: MediaRef;
  aiGenerated: boolean;
  error?: AdapterError;
}

export interface VideoAdapter {
  readonly name: string;
  submit(req: VideoRequest): Promise<VideoJob>;
  poll(jobId: string): Promise<VideoJob>;
}
