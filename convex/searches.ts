import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { spend } from "./limits";
import { measuredFields } from "./schema";

const FRESH_FOR_MS = 24 * 60 * 60 * 1000;

/** The latest search for a niche, if it is from the last day. */
export const fresh = internalQuery({
  args: { niche: v.string() },
  handler: async (ctx, { niche }) => {
    const latest = await ctx.db
      .query("searches")
      .withIndex("by_visitor_and_niche", (q) => q.eq("visitorId", undefined).eq("niche", niche))
      .order("desc")
      .first();
    return latest && Date.now() - latest._creationTime < FRESH_FOR_MS ? latest : null;
  },
});

export const pay = internalMutation({ args: {}, handler: (ctx) => spend(ctx, "searches") });

export const save = internalMutation({
  args: {
    niche: v.string(),
    queries: v.array(v.string()),
    videosSeen: v.number(),
    breakouts: v.array(v.object(measuredFields)),
    visitorId: v.optional(v.string()),
  },
  handler: (ctx, search) => ctx.db.insert("searches", search),
});
