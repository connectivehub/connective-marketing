// Talks to Buffer. Written from developers.buffer.com on 25 Dec 2026 and never yet run on a
// real account. Two things are unconfirmed until the rehearsal: whether a new Instagram post
// accepts `isAiGenerated` (the pages only show it on a post you read back), and the exact name
// of the upload's returned id. A wrong guess fails the post. It never sends it half right.

import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { NewPost, Publisher } from "./send.ts";
import type { Channel } from "./types.ts";

const API = "https://api.buffer.com";
const UPLOADS = "https://uploads.buffer.com/uploads";
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const SERVICES: Record<string, Channel> = { linkedin: "linkedin", twitter: "x", x: "x", instagram: "instagram", tiktok: "tiktok" };

/** Instagram wants to be told a video is a Reel. Both apps take the AI label. */
function metadata({ channel, video, aiLabel }: NewPost): Record<string, unknown> | undefined {
  const ai = aiLabel ? { isAiGenerated: true } : {};
  if (channel === "instagram" && (video !== undefined || aiLabel)) return { instagram: { type: "reel", shouldShareToFeed: true, ...ai } };
  if (channel === "tiktok" && aiLabel) return { tiktok: ai };
  return undefined;
}

type Fetch = typeof fetch;
const base64 = (text: string): string => Buffer.from(text, "utf8").toString("base64");

export function createBufferPublisher(apiKey: string, fetcher: Fetch = fetch): Publisher {
  if (!apiKey) throw new Error("BUFFER_API_KEY isn't set");

  async function ask<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const response = await fetcher(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error(`Buffer answered ${response.status}`);
    const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (body.errors?.length) throw new Error(`Buffer refused: ${body.errors.map((error) => error.message).join("; ")}`);
    if (body.data === undefined) throw new Error("Buffer sent no data");
    return body.data;
  }

  let organization: Promise<string> | undefined;
  const organizationId = (): Promise<string> =>
    (organization ??= ask<{ account: { organizations: { id: string }[] } }>(
      "query { account { organizations { id } } }",
    ).then(({ account }) => {
      if (account.organizations.length !== 1) throw new Error("the key must belong to exactly one Buffer organization");
      return account.organizations[0]!.id;
    }));

  async function upload(file: string): Promise<string> {
    const size = statSync(file).size;
    if (size > MAX_UPLOAD_BYTES) throw new Error(`${path.basename(file)} is over Buffer's 100 MB`);
    const metadata = `filename ${base64(path.basename(file))},organizationId ${base64(await organizationId())}`;
    const response = await fetcher(UPLOADS, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Tus-Resumable": "1.0.0",
        "Content-Type": "application/offset+octet-stream",
        "Upload-Length": String(size),
        "Upload-Metadata": metadata,
      },
      body: new Uint8Array(readFileSync(file)),
    });
    if (!response.ok) throw new Error(`Buffer's upload answered ${response.status}`);
    const { id } = (await response.json()) as { id?: string };
    if (!id) throw new Error("Buffer's upload sent no id");
    return id;
  }

  return {
    async channels() {
      const { channels } = await ask<{
        channels: { id: string; service: string; isDisconnected: boolean; isQueuePaused: boolean }[];
      }>("query($input: ChannelsInput!) { channels(input: $input) { id service isDisconnected isQueuePaused } }", {
        input: { organizationId: await organizationId() },
      });
      const found: Partial<Record<Channel, string>> = {};
      for (const channel of channels) {
        const name = SERVICES[channel.service.toLowerCase()];
        if (name === undefined || channel.isDisconnected) continue;
        if (found[name] !== undefined) throw new Error(`two ${name} channels are connected, so it isn't clear which to use`);
        found[name] = channel.id;
      }
      return found;
    },

    async scheduled(channelId) {
      const texts: string[] = [];
      let after: string | null = null;
      do {
        const page: {
          posts: {
            edges: { node: { text: string; channelId: string } }[];
            pageInfo: { hasNextPage: boolean; endCursor: string | null };
          };
        } = await ask(
          `query($input: PostsInput!, $after: String) {
            posts(first: 50, after: $after, input: $input) {
              edges { node { text channelId } }
              pageInfo { hasNextPage endCursor }
            }
          }`,
          { input: { organizationId: await organizationId(), filter: { status: ["scheduled"] } }, after },
        );
        texts.push(...page.posts.edges.filter(({ node }) => node.channelId === channelId).map(({ node }) => node.text));
        after = page.posts.pageInfo.hasNextPage ? page.posts.pageInfo.endCursor : null;
      } while (after !== null);
      return texts;
    },

    async create(post: NewPost) {
      const input: Record<string, unknown> = {
        channelId: post.channelId,
        text: post.text,
        schedulingType: "automatic",
        ...(post.dueAt === undefined
          ? { mode: "addToQueue", saveToDraft: true }
          : { mode: "customScheduled", dueAt: post.dueAt, saveToDraft: false }),
        ...(post.video === undefined ? {} : { assets: [{ video: { id: await upload(post.video) } }] }),
        ...(metadata(post) === undefined ? {} : { metadata: metadata(post) }),
      };
      const { createPost } = await ask<{ createPost: { post?: { id: string }; message?: string } }>(
        `mutation($input: CreatePostInput!) {
          createPost(input: $input) {
            ... on PostActionSuccess { post { id } }
            ... on MutationError { message }
          }
        }`,
        { input },
      );
      if (!createPost.post?.id) throw new Error(`Buffer refused: ${createPost.message ?? "no reason given"}`);
      return createPost.post.id;
    },
  };
}
