import { v } from "convex/values";
import { type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";
import { checkVisitor } from "./chats";

const FIRST = ["Viral", "Bold", "Quick", "Sunny", "Lucky", "Clever", "Golden", "Wild", "Fresh", "Bright", "Mighty", "Cosmic", "Silent", "Royal", "Electric", "Velvet"];
const SECOND = ["Otter", "Fox", "Panda", "Falcon", "Koala", "Tiger", "Llama", "Dolphin", "Gecko", "Raven", "Lynx", "Moose", "Heron", "Bison", "Cobra", "Puffin"];

const pick = (words: string[]) => words[Math.floor(Math.random() * words.length)];

const findVisitor = (ctx: QueryCtx, visitorId: string) =>
  ctx.db
    .query("visitors")
    .withIndex("by_visitor", (q) => q.eq("visitorId", visitorId))
    .unique();

/** Something like "ViralOtter427" that nobody has. The number grows if names run short. */
async function freeUsername(ctx: MutationCtx) {
  for (let size = 1_000; ; size *= 2) {
    const username = `${pick(FIRST)}${pick(SECOND)}${Math.floor(Math.random() * size)}`;
    const holder = await ctx.db
      .query("visitors")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (!holder) return username;
  }
}

/** Null on the first visit, until `arrive` has run. */
export const me = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const visitor = await findVisitor(ctx, visitorId);
    return visitor && { username: visitor.username, joinedAt: visitor._creationTime };
  },
});

/**
 * Gives a new visitor a username. It is only what they are called: their secret visitor ID
 * is what owns chats and saves, so knowing a username opens nothing.
 */
export const arrive = mutation({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    checkVisitor(visitorId);
    if (await findVisitor(ctx, visitorId)) return;
    await ctx.db.insert("visitors", { visitorId, username: await freeUsername(ctx) });
  },
});

/** Swaps the username for a new one, as often as they like. */
export const shuffle = mutation({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const visitor = await findVisitor(ctx, visitorId);
    if (visitor) await ctx.db.patch(visitor._id, { username: await freeUsername(ctx) });
  },
});
