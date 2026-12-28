import { v } from "convex/values";
import { shortlist } from "../src/lib/breakouts";
import { keepCovers } from "../src/lib/covers";
import { measureBreakouts, settle } from "../src/lib/measure";
import { searchTikTok } from "../src/lib/tiktok";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, query } from "./_generated/server";
import { withDetails } from "./posts";
import { measuredFields } from "./schema";

/** Shown in the studio before anyone searches. Refreshed weekly, see crons.ts. */
const NICHES = [
  { name: "Skincare", searches: ["skincare that cleared my skin", "honest skincare review", "skincare routine"] },
  { name: "Protein coffee", searches: ["protein coffee", "protein coffee review"] },
  { name: "Home workouts", searches: ["home workout results", "resistance bands workout"] },
  { name: "Pet products", searches: ["dog product review", "cat must haves"] },
  { name: "Kitchen gadgets", searches: ["kitchen gadget review", "amazon kitchen finds"] },
  { name: "Study apps", searches: ["study apps", "how i study with ai", "study tips for students"] },
];

const TO_MEASURE = 14;
const TO_KEEP = 6;

export const list = query({
  args: {},
  handler: async (ctx) => {
    const niches = await Promise.all(
      NICHES.map(async ({ name }) => {
        const breakouts = await ctx.db
          .query("nicheBreakouts")
          .withIndex("by_niche", (q) => q.eq("niche", name))
          .collect();
        return {
          name,
          breakouts: await withDetails(
            ctx,
            breakouts.sort((a, b) => b.multiple - a.multiple),
          ),
        };
      }),
    );
    return niches.filter(({ breakouts }) => breakouts.length);
  },
});

export const refreshAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    for (const [index, niche] of NICHES.entries()) {
      await ctx.scheduler.runAfter(index * 15_000, internal.niches.refresh, niche);
    }
  },
});

export const refresh = internalAction({
  args: { name: v.string(), searches: v.array(v.string()) },
  handler: async (ctx, { name, searches }) => {
    const found = (await settle("TikTok search", searches.map(searchTikTok))).flat();
    const breakouts = await measureBreakouts(shortlist(found, TO_MEASURE), TO_KEEP);
    // Last week's videos are better than none.
    if (!breakouts.length) return;
    await ctx.runMutation(internal.niches.replace, {
      niche: name,
      breakouts: await keepCovers(ctx, breakouts),
    });
  },
});

export const replace = internalMutation({
  args: { niche: v.string(), breakouts: v.array(v.object(measuredFields)) },
  handler: async (ctx, { niche, breakouts }) => {
    const old = await ctx.db
      .query("nicheBreakouts")
      .withIndex("by_niche", (q) => q.eq("niche", niche))
      .collect();
    for (const { _id } of old) await ctx.db.delete(_id);
    for (const breakout of breakouts) await ctx.db.insert("nicheBreakouts", { niche, ...breakout });
  },
});
