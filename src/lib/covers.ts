import { internal } from "../../convex/_generated/api";
import type { ActionCtx } from "../../convex/_generated/server";

/** Saves each thumbnail, since TikTok's links expire. Returns the videos without them. */
export async function keepCovers<Video extends { postId: string; cover: string | null }>(
  ctx: ActionCtx,
  videos: Video[],
) {
  const posts = await ctx.runQuery(internal.posts.getMany, {
    postIds: videos.map(({ postId }) => postId),
  });
  const kept = new Set(posts.filter(({ coverId }) => coverId).map(({ postId }) => postId));

  return Promise.all(
    videos.map(async ({ cover, ...video }) => {
      if (cover && !kept.has(video.postId)) {
        try {
          const image = await (await fetch(cover)).blob();
          // Browsers can't show HEIC, which some providers link to.
          if (/^image\/(jpeg|webp|png)/.test(image.type)) {
            const coverId = await ctx.storage.store(image);
            await ctx.runMutation(internal.posts.save, { postId: video.postId, coverId });
          } else console.warn(`Skipped a ${image.type} thumbnail`);
        } catch (error) {
          console.error("Saving a thumbnail failed", error);
        }
      }
      return video;
    }),
  );
}
