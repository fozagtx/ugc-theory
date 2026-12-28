import { ConvexError, v } from "convex/values";
import { mutation, type QueryCtx, query } from "./_generated/server";
import { checkVisitor } from "./chats";

export const findVisitor = (ctx: QueryCtx, visitorId: string) =>
  ctx.db
    .query("visitors")
    .withIndex("by_visitor", (q) => q.eq("visitorId", visitorId))
    .unique();

/** Null until the visitor has claimed a username. */
export const me = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const visitor = await findVisitor(ctx, visitorId);
    return visitor && { username: visitor.username };
  },
});

/**
 * Claims a username, or swaps the current one. It is only what a visitor is called:
 * their secret visitor ID is what owns chats and saves, so knowing a username opens nothing.
 */
export const claim = mutation({
  args: { visitorId: v.string(), username: v.string() },
  handler: async (ctx, { visitorId, ...args }) => {
    checkVisitor(visitorId);
    const username = args.username.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      throw new ConvexError("Use 3 to 20 letters, numbers or underscores.");
    }
    const key = username.toLowerCase();
    const holder = await ctx.db
      .query("visitors")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (holder && holder.visitorId !== visitorId) {
      throw new ConvexError("That username is taken. Try another.");
    }
    const visitor = await findVisitor(ctx, visitorId);
    if (visitor) await ctx.db.patch(visitor._id, { username, key });
    else await ctx.db.insert("visitors", { visitorId, username, key });
  },
});
