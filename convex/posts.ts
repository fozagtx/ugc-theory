import { v } from "convex/values";
import { internalMutation, internalQuery, type QueryCtx } from "./_generated/server";

const find = (ctx: QueryCtx, postId: string) =>
  ctx.db
    .query("posts")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .unique();

/** Adds each video's thumbnail and opening words, for showing it on a page. */
export function withDetails<Video extends { postId: string }>(ctx: QueryCtx, videos: Video[]) {
  return Promise.all(
    videos.map(async (video) => {
      const post = await find(ctx, video.postId);
      return {
        ...video,
        cover: post?.coverId ? await ctx.storage.getUrl(post.coverId) : null,
        opening: post?.transcript?.slice(0, 140) ?? null,
      };
    }),
  );
}

export const getMany = internalQuery({
  args: { postIds: v.array(v.string()) },
  handler: async (ctx, { postIds }) => {
    const posts = await Promise.all(postIds.map((postId) => find(ctx, postId)));
    return posts.filter((post) => post !== null);
  },
});

export const save = internalMutation({
  args: {
    postId: v.string(),
    coverId: v.optional(v.id("_storage")),
    transcript: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, { postId, ...details }) => {
    const post = await find(ctx, postId);
    if (post) await ctx.db.patch(post._id, details);
    else await ctx.db.insert("posts", { postId, ...details });
  },
});
