import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, type QueryCtx, query } from "./_generated/server";
import { spend } from "./limits";
import { breakoutFields, formatFields, scriptFields, theoryStatus } from "./schema";

// A search takes a minute or two. Convex does not retry an action that dies.
const GIVE_UP_AFTER_MS = 10 * 60 * 1000;

/** The random ID a browser keeps to itself. Holding it is what makes a theory yours. */
export function checkVisitor(visitorId: string) {
  if (!/^[0-9a-f-]{36}$/.test(visitorId)) throw new ConvexError("Reload the page to start.");
}

export async function ownTheory(ctx: QueryCtx, theoryId: Id<"theories">, visitorId: string) {
  const theory = await ctx.db.get(theoryId);
  if (!theory || theory.visitorId !== visitorId) throw new ConvexError("Theory not found.");
  return theory;
}

/** Public: anyone with the link can read a theory. Only its owner can add to it. */
export const view = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("theories", args.id);
    const theory = id && (await ctx.db.get(id));
    if (!theory) return null;

    const [breakouts, formats, scripts, videos] = await Promise.all([
      ctx.db.query("breakouts").withIndex("by_theory", (q) => q.eq("theoryId", id)).collect(),
      ctx.db.query("formats").withIndex("by_theory", (q) => q.eq("theoryId", id)).collect(),
      ctx.db.query("scripts").withIndex("by_theory", (q) => q.eq("theoryId", id)).collect(),
      ctx.db.query("videos").withIndex("by_theory", (q) => q.eq("theoryId", id)).collect(),
    ]);
    return {
      brief: theory.brief,
      status: theory.status,
      problem: theory.problem,
      searches: theory.searches,
      videosSeen: theory.videosSeen,
      breakouts: breakouts.sort((a, b) => b.multiple - a.multiple),
      formats,
      scripts,
      videos: await Promise.all(
        videos.map(async ({ _id, scriptId, status, problem, storageId }) => ({
          _id,
          scriptId,
          status,
          problem,
          url: storageId ? await ctx.storage.getUrl(storageId) : null,
        })),
      ),
    };
  },
});

export const listMine = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const theories = await ctx.db
      .query("theories")
      .withIndex("by_visitor", (q) => q.eq("visitorId", visitorId))
      .order("desc")
      .take(20);
    return theories.map(({ _id, brief, status }) => ({ id: _id, brief, status }));
  },
});

export const create = mutation({
  args: { visitorId: v.string(), brief: v.string(), productUrl: v.string() },
  handler: async (ctx, args): Promise<Id<"theories">> => {
    checkVisitor(args.visitorId);
    const brief = args.brief.trim();
    if (brief.length < 3 || brief.length > 500) {
      throw new ConvexError("Describe your product or niche in 3 to 500 characters.");
    }
    const productUrl = args.productUrl.trim() || null;
    if (productUrl && !isWebPage(productUrl)) {
      throw new ConvexError("That link doesn't look right. It should start with https://");
    }

    await spend(ctx, "searches");
    const theory = { visitorId: args.visitorId, brief, productUrl };
    const id = await ctx.db.insert("theories", { ...theory, status: "planning" });
    await ctx.scheduler.runAfter(0, internal.agents.findFormats, { theoryId: id, ...theory });
    await ctx.scheduler.runAfter(GIVE_UP_AFTER_MS, internal.theories.giveUp, { id });
    return id;
  },
});

function isWebPage(url: string) {
  return url.length <= 500 && URL.canParse(url) && /^https?:$/.test(new URL(url).protocol);
}

export const giveUp = internalMutation({
  args: { id: v.id("theories") },
  handler: async (ctx, { id }) => {
    const theory = await ctx.db.get(id);
    if (!theory || theory.status === "done" || theory.status === "failed") return;
    await ctx.db.patch(id, { status: "failed", problem: "The search took too long. Try again." });
  },
});

export const update = internalMutation({
  args: {
    id: v.id("theories"),
    status: theoryStatus,
    problem: v.optional(v.string()),
    searches: v.optional(v.array(v.string())),
    videosSeen: v.optional(v.number()),
  },
  handler: async (ctx, { id, ...changes }) => {
    await ctx.db.patch(id, changes);
  },
});

export const addBreakouts = internalMutation({
  args: { theoryId: v.id("theories"), breakouts: v.array(v.object(breakoutFields)) },
  handler: async (ctx, { theoryId, breakouts }) => {
    for (const breakout of breakouts) await ctx.db.insert("breakouts", { theoryId, ...breakout });
  },
});

export const addTranscript = internalMutation({
  args: { theoryId: v.id("theories"), postId: v.string(), transcript: v.string() },
  handler: async (ctx, { theoryId, postId, transcript }) => {
    const breakouts = await ctx.db
      .query("breakouts")
      .withIndex("by_theory", (q) => q.eq("theoryId", theoryId))
      .collect();
    const breakout = breakouts.find((row) => row.postId === postId);
    if (breakout) await ctx.db.patch(breakout._id, { transcript });
  },
});

export const addFormats = internalMutation({
  args: { theoryId: v.id("theories"), formats: v.array(v.object(formatFields)) },
  handler: async (ctx, { theoryId, formats }) => {
    for (const format of formats) await ctx.db.insert("formats", { theoryId, ...format });
    await ctx.db.patch(theoryId, { status: "done" });
  },
});

/** Everything the writer needs, once the visitor is known to own the theory. */
export const startScript = internalMutation({
  args: { formatId: v.string(), visitorId: v.string() },
  handler: async (ctx, args) => {
    const formatId = ctx.db.normalizeId("formats", args.formatId);
    const format = formatId && (await ctx.db.get(formatId));
    if (!format) throw new ConvexError("Format not found.");
    const theory = await ownTheory(ctx, format.theoryId, args.visitorId);
    await spend(ctx, "scripts");
    const breakouts = await ctx.db
      .query("breakouts")
      .withIndex("by_theory", (q) => q.eq("theoryId", theory._id))
      .collect();
    return {
      theoryId: theory._id,
      formatId: format._id,
      brief: theory.brief,
      productUrl: theory.productUrl,
      format: {
        name: format.name,
        summary: format.summary,
        hook: format.hook,
        why: format.why,
        beats: format.beats,
      },
      examples: breakouts
        .filter(({ postId }) => format.postIds.includes(postId))
        .map(({ description, transcript, seconds }) => ({ description, transcript, seconds })),
    };
  },
});

export const addScript = internalMutation({
  args: { theoryId: v.id("theories"), formatId: v.id("formats"), ...scriptFields },
  handler: async (ctx, script) => {
    await ctx.db.insert("scripts", script);
  },
});

export const startRecording = internalMutation({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    checkVisitor(visitorId);
    await spend(ctx, "recordings");
  },
});
