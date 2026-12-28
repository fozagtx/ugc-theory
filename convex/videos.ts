import { Treg, TregError } from "@superdesign/treg-sdk";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation } from "./_generated/server";
import { spend } from "./limits";
import { ownTheory } from "./theories";

// Kling 4.5 with sound, at $0.049 a second. The page states the length and price in
// src/components/studio/theory-view.tsx, so change them together.
const MODEL = "replicate.video-gen.kling-4-5-preview";
const PREVIEW_SECONDS = 8;
const MAX_COST_USD = 0.45;

const POLL_EVERY_MS = 10_000;
const MAX_POLLS = 90;

type Prediction = { id: string; status: string; output?: string | string[] | null };

const client = () => new Treg({ token: process.env.TREG_TOKEN });

export const create = mutation({
  args: { scriptId: v.string(), visitorId: v.string() },
  handler: async (ctx, args) => {
    const scriptId = ctx.db.normalizeId("scripts", args.scriptId);
    const script = scriptId && (await ctx.db.get(scriptId));
    if (!script) throw new ConvexError("Script not found.");
    await ownTheory(ctx, script.theoryId, args.visitorId);

    const latest = await ctx.db
      .query("videos")
      .withIndex("by_script", (q) => q.eq("scriptId", script._id))
      .order("desc")
      .first();
    if (latest?.status === "making") throw new ConvexError("This video is already being made.");

    await spend(ctx, "videos");
    const id = await ctx.db.insert("videos", {
      theoryId: script.theoryId,
      scriptId: script._id,
      prompt: script.videoPrompt,
      status: "making",
    });
    await ctx.scheduler.runAfter(0, internal.videos.start, { id, prompt: script.videoPrompt });
  },
});

export const start = internalAction({
  args: { id: v.id("videos"), prompt: v.string() },
  handler: async (ctx, { id, prompt }) => {
    try {
      const { data, callId } = await client().call<Prediction>(MODEL, {
        method: "POST",
        body: {
          input: {
            prompt,
            duration: PREVIEW_SECONDS,
            resolution: "480p",
            aspect_ratio: "9:16",
          },
        },
        maxCostUsd: MAX_COST_USD,
        idempotencyKey: id,
      });
      await ctx.runMutation(internal.videos.update, { id, jobId: data.id });
      await ctx.scheduler.runAfter(POLL_EVERY_MS, internal.videos.poll, {
        id,
        jobId: data.id,
        callId,
        polls: 1,
      });
    } catch (error) {
      console.error("Could not start the video", error);
      const isBroke = error instanceof TregError && error.status === 402;
      await ctx.runMutation(internal.videos.update, {
        id,
        status: "failed",
        problem: isBroke
          ? "The treg balance is too low to make a video."
          : "The video could not be started. Try again.",
      });
    }
  },
});

/** Checks the job until it ends, then keeps the file: the generator's own link expires. */
export const poll = internalAction({
  args: {
    id: v.id("videos"),
    jobId: v.string(),
    callId: v.union(v.string(), v.null()),
    polls: v.number(),
  },
  handler: async (ctx, { id, jobId, callId, polls }) => {
    const fail = (problem: string) =>
      ctx.runMutation(internal.videos.update, { id, status: "failed", problem });

    try {
      const { data } = await client().call<Prediction>("replicate.predictions.get", {
        params: { id: jobId },
      });
      if (data.status === "failed" || data.status === "canceled") {
        await fail("The video model could not make this one. Try again.");
        return;
      }
      const output = Array.isArray(data.output) ? data.output[0] : data.output;
      if (data.status === "succeeded" && output) {
        const file = await fetch(output);
        if (!file.ok) throw new Error(`Downloading the video failed: ${file.status}`);
        const storageId = await ctx.storage.store(await file.blob());
        const record = callId ? await client().calls.get(callId).catch(() => null) : null;
        const charged = record?.charged_micro;
        await ctx.runMutation(internal.videos.update, {
          id,
          status: "ready",
          storageId,
          ...(typeof charged === "number" && { costUsd: charged / 1_000_000 }),
        });
        return;
      }
    } catch (error) {
      console.error("Checking the video failed", error);
    }

    if (polls >= MAX_POLLS) await fail("The video took too long. Try again.");
    else {
      await ctx.scheduler.runAfter(POLL_EVERY_MS, internal.videos.poll, {
        id,
        jobId,
        callId,
        polls: polls + 1,
      });
    }
  },
});

export const update = internalMutation({
  args: {
    id: v.id("videos"),
    status: v.optional(v.union(v.literal("ready"), v.literal("failed"))),
    problem: v.optional(v.string()),
    jobId: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    costUsd: v.optional(v.number()),
  },
  handler: async (ctx, { id, ...changes }) => {
    await ctx.db.patch(id, changes);
  },
});
