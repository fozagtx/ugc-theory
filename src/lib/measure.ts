import { BREAKOUT_MULTIPLE, usualPlays } from "./breakouts";
import { recentPosts, type TikTok } from "./tiktok";

/** The results that worked. Fails only when none did. */
export async function settle<T>(what: string, work: Promise<T>[]) {
  const results = await Promise.allSettled(work);
  const failures = results.filter((result) => result.status === "rejected");
  for (const { reason } of failures) console.error(`${what} failed`, reason);
  if (work.length && failures.length === work.length) throw failures[0].reason;
  return results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
}

/** Compares each video with its creator's usual views. Keeps the breakouts, biggest first. */
export async function measureBreakouts(videos: TikTok[], keep: number) {
  const measured = await settle(
    "Reading a creator's posts",
    videos.map(async ({ secUid, ...video }) => {
      const usual = usualPlays({ secUid, ...video }, await recentPosts(secUid));
      return usual && { ...video, usualPlays: usual, multiple: video.plays / usual };
    }),
  );
  return measured
    .filter((video) => video !== null && video !== 0)
    .filter(({ multiple }) => multiple >= BREAKOUT_MULTIPLE)
    .sort((a, b) => b.multiple - a.multiple)
    .slice(0, keep);
}
