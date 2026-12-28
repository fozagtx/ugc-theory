import type { TikTok } from "./tiktok";

const DAY_MS = 24 * 60 * 60 * 1000;

const MIN_PLAYS = 10_000;
const MAX_SECONDS = 180;
const MAX_AGE_DAYS = 365;
/** A post keeps gaining views for a while, so newer ones would drag the usual down. */
const SETTLED_AFTER_DAYS = 2;
const MIN_POSTS_TO_COMPARE = 3;

export const BREAKOUT_MULTIPLE = 5;

/** The videos worth measuring: enough views, recent, and large for the creator's following. */
export function shortlist(videos: TikTok[], size: number, now = Date.now()) {
  const unique = new Map(videos.map((video) => [video.postId, video]));
  const ranked = [...unique.values()]
    .filter(
      ({ plays, seconds, postedAt }) =>
        plays >= MIN_PLAYS &&
        seconds > 0 &&
        seconds <= MAX_SECONDS &&
        now - Date.parse(postedAt) <= MAX_AGE_DAYS * DAY_MS,
    )
    .sort((a, b) => reach(b) - reach(a));

  // One video per creator, so a theory never rests on a single account.
  const creators = new Set<string>();
  return ranked
    .filter(({ secUid }) => !creators.has(secUid) && creators.add(secUid))
    .slice(0, size);
}

const reach = ({ plays, followers }: TikTok) => plays / Math.max(followers, 1_000);

/** The median views of a creator's other posts, or null when there are too few to tell. */
export function usualPlays(video: TikTok, posts: TikTok[], now = Date.now()) {
  const plays = posts
    .filter(
      ({ postId, postedAt }) =>
        postId !== video.postId && now - Date.parse(postedAt) >= SETTLED_AFTER_DAYS * DAY_MS,
    )
    .map((post) => post.plays)
    .sort((a, b) => a - b);
  if (plays.length < MIN_POSTS_TO_COMPARE) return null;

  const middle = Math.floor(plays.length / 2);
  const median = plays.length % 2 ? plays[middle] : (plays[middle - 1] + plays[middle]) / 2;
  return Math.max(Math.round(median), 1);
}
