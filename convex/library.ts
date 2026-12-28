import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { internalQuery, mutation, type QueryCtx, query } from "./_generated/server";
import { checkVisitor } from "./chats";
import { withDetails } from "./posts";
import { measuredFields } from "./schema";

const MOST_SAVED = 500;

/** The video in a Browse row, without the fields that belong to the row. */
function measured(row: Doc<"nicheBreakouts">) {
  const keys = Object.keys(measuredFields);
  return Object.fromEntries(Object.entries(row).filter(([key]) => keys.includes(key))) as Doc<"saves">["video"];
}

const savedBy = (ctx: QueryCtx, visitorId: string) =>
  ctx.db.query("saves").withIndex("by_visitor_and_post", (q) => q.eq("visitorId", visitorId));

/** Just the IDs, for showing which videos on a page are saved. */
export const savedIds = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) =>
    (await savedBy(ctx, visitorId).take(MOST_SAVED)).map(({ postId }) => postId),
});

/** Saved videos by niche, the niche saved to last first. */
export const list = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const saves = await savedBy(ctx, visitorId).take(MOST_SAVED);
    saves.sort((a, b) => b._creationTime - a._creationTime);
    const niches = [...new Set(saves.map(({ niche }) => niche))];
    return Promise.all(
      niches.map(async (niche) => ({
        niche,
        videos: await withDetails(
          ctx,
          saves
            .filter((save) => save.niche === niche)
            .map(({ video }) => video)
            .sort((a, b) => b.multiple - a.multiple),
        ),
      })),
    );
  },
});

export const forNiche = internalQuery({
  args: { visitorId: v.string(), niche: v.string() },
  handler: async (ctx, { visitorId, niche }) => {
    const saves = await savedBy(ctx, visitorId).take(MOST_SAVED);
    return {
      niches: [...new Set(saves.map((save) => save.niche))],
      breakouts: saves
        .filter((save) => save.niche === niche)
        .map(({ video }) => video)
        .sort((a, b) => b.multiple - a.multiple),
    };
  },
});

/** Saves videos from a chat's search, or from Browse when there is no search. */
export const save = mutation({
  args: {
    visitorId: v.string(),
    searchId: v.union(v.id("searches"), v.null()),
    niche: v.string(),
    postIds: v.array(v.string()),
  },
  handler: async (ctx, { visitorId, searchId, niche, postIds }) => {
    checkVisitor(visitorId);
    const shown = searchId
      ? ((await ctx.db.get(searchId))?.breakouts ?? [])
      : (
          await ctx.db
            .query("nicheBreakouts")
            .withIndex("by_niche", (q) => q.eq("niche", niche))
            .collect()
        ).map(measured);

    const saved = new Set((await savedBy(ctx, visitorId).take(MOST_SAVED)).map(({ postId }) => postId));
    const fresh = shown.filter(({ postId }) => postIds.includes(postId) && !saved.has(postId));
    if (saved.size + fresh.length > MOST_SAVED) {
      throw new ConvexError(`Your library is full at ${MOST_SAVED} videos. Remove some first.`);
    }
    for (const video of fresh) {
      await ctx.db.insert("saves", {
        visitorId,
        niche: niche.toLowerCase(),
        postId: video.postId,
        video,
      });
    }
  },
});

export const remove = mutation({
  args: { visitorId: v.string(), postIds: v.array(v.string()) },
  handler: async (ctx, { visitorId, postIds }) => {
    for (const postId of postIds) {
      const save = await ctx.db
        .query("saves")
        .withIndex("by_visitor_and_post", (q) => q.eq("visitorId", visitorId).eq("postId", postId))
        .unique();
      if (save) await ctx.db.delete(save._id);
    }
  },
});
