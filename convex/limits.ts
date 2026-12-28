import { ConvexError } from "convex/values";
import type { MutationCtx } from "./_generated/server";

/** Runs a day for the whole app, across all visitors. They bound the bill. */
const DAILY_LIMITS = { messages: 200, searches: 40, scripts: 80, videos: 5, recordings: 60 };

export async function spend(ctx: MutationCtx, kind: keyof typeof DAILY_LIMITS) {
  const day = new Date().toISOString().slice(0, 10);
  const row = await ctx.db
    .query("usage")
    .withIndex("by_day_and_kind", (q) => q.eq("day", day).eq("kind", kind))
    .unique();
  if ((row?.count ?? 0) >= DAILY_LIMITS[kind]) {
    throw new ConvexError(`Today's ${kind} are used up. Try again tomorrow.`);
  }
  if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
  else await ctx.db.insert("usage", { day, kind, count: 1 });
}
