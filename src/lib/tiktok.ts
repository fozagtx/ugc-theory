import { Treg, TregError } from "@superdesign/treg-sdk";
import { z } from "zod";

export type TikTok = {
  postId: string;
  url: string;
  username: string;
  secUid: string;
  description: string;
  plays: number;
  likes: number;
  followers: number;
  seconds: number;
  postedAt: string;
  /** A link that expires within hours. */
  cover: string | null;
};

const PAID_CAP_USD = 0.005;

// treg picks among providers, and each returns its own row shape. crawl4ai is the
// cheapest and tikhub the usual fallback; rows in any other shape are dropped.
const crawl4aiRow = z
  .object({
    post_id: z.string(),
    url: z.url(),
    description: z.string().nullish(),
    created_at: z.string(),
    cover: z.string().nullish(),
    duration_s: z.number().nullish(),
    author: z.object({
      username: z.string(),
      sec_uid: z.string(),
      followers: z.number().nullish(),
    }),
    stats: z.object({ plays: z.number(), likes: z.number().nullish() }),
  })
  .transform(
    (row): TikTok => ({
      postId: row.post_id,
      url: row.url,
      username: row.author.username,
      secUid: row.author.sec_uid,
      description: row.description ?? "",
      plays: row.stats.plays,
      likes: row.stats.likes ?? 0,
      followers: row.author.followers ?? 0,
      seconds: Math.round(row.duration_s ?? 0),
      postedAt: row.created_at,
      cover: row.cover ?? null,
    }),
  );

const tikhubPost = z.object({
  aweme_id: z.string(),
  desc: z.string().nullish(),
  create_time: z.number(),
  author: z.object({
    unique_id: z.string(),
    sec_uid: z.string(),
    follower_count: z.number().nullish(),
  }),
  statistics: z.object({ play_count: z.number(), digg_count: z.number().nullish() }),
  video: z
    .object({
      duration: z.number().nullish(),
      cover: z.object({ url_list: z.array(z.string()) }).nullish(),
    })
    .nullish(),
});

const tikhubRow = z
  .union([z.object({ aweme_info: tikhubPost }).transform((row) => row.aweme_info), tikhubPost])
  .transform(
    (post): TikTok => ({
      postId: post.aweme_id,
      url: `https://www.tiktok.com/@${post.author.unique_id}/video/${post.aweme_id}`,
      username: post.author.unique_id,
      secUid: post.author.sec_uid,
      description: post.desc ?? "",
      plays: post.statistics.play_count,
      likes: post.statistics.digg_count ?? 0,
      followers: post.author.follower_count ?? 0,
      seconds: Math.round((post.video?.duration ?? 0) / 1000),
      postedAt: new Date(post.create_time * 1000).toISOString(),
      cover: post.video?.cover?.url_list.at(-1) ?? null,
    }),
  );

const row = z.union([crawl4aiRow, tikhubRow]);

export function parseVideos(rows: unknown[]): TikTok[] {
  return rows.flatMap((raw) => {
    const parsed = row.safeParse(raw);
    return parsed.success ? [parsed.data] : [];
  });
}

const treg = () => new Treg({ token: process.env.TREG_TOKEN });

/** Uses the day's free calls first, then pays from the balance. */
async function listVideos(tool: string, body: Record<string, unknown>) {
  type Answer = { output: { videos: unknown[] } };
  const options = { method: "POST", body, headers: { "X-Treg-Route-Prefer": "crawl4ai,tikhub" } };
  const { data } = await treg()
    .call<Answer>(`${tool}:free`, options)
    .catch((error) => {
      const isUsedUp = error instanceof TregError && [402, 403, 429].includes(error.status);
      if (!isUsedUp) throw error;
      return treg().call<Answer>(tool, { ...options, maxCostUsd: PAID_CAP_USD });
    });
  return parseVideos(data.output.videos);
}

export const searchTikTok = (q: string) =>
  listVideos("treg.tiktok.search.videos", { q, limit: 20 });

export const recentPosts = (secUid: string) =>
  listVideos("treg.tiktok.user.videos", { sec_uid: secUid, limit: 20 });

/** What is said in the video, or null when it has no captions. Costs about $0.002. */
export async function transcriptOf(url: string) {
  const { data } = await treg().call<{ transcript?: string | null }>(
    "scrapecreators.v1-tiktok-video-transcript",
    { params: { url }, maxCostUsd: PAID_CAP_USD },
  );
  return data.transcript ? plainText(data.transcript) : null;
}

/** Drops the header, cue numbers and timings from a WebVTT file. */
export function plainText(webVtt: string) {
  return webVtt
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && line !== "WEBVTT" && !line.includes("-->") && !/^\d+$/.test(line))
    .join(" ");
}
