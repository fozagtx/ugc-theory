import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const theoryStatus = v.union(
  v.literal("planning"),
  v.literal("searching"),
  v.literal("measuring"),
  v.literal("listening"),
  v.literal("explaining"),
  v.literal("done"),
  v.literal("failed"),
);

/** A video and how far it beat its creator's usual views. */
export const measuredFields = {
  postId: v.string(),
  url: v.string(),
  username: v.string(),
  description: v.string(),
  plays: v.number(),
  likes: v.number(),
  followers: v.number(),
  /** Median views of the creator's other recent posts. */
  usualPlays: v.number(),
  /** plays / usualPlays */
  multiple: v.number(),
  seconds: v.number(),
  postedAt: v.string(),
};

export const breakoutFields = {
  ...measuredFields,
  transcript: v.union(v.string(), v.null()),
};

export const formatFields = {
  name: v.string(),
  summary: v.string(),
  hook: v.string(),
  why: v.string(),
  beats: v.array(v.object({ name: v.string(), what: v.string() })),
  postIds: v.array(v.string()),
};

export const scriptFields = {
  title: v.string(),
  hook: v.string(),
  shots: v.array(v.object({ seconds: v.number(), show: v.string(), say: v.string() })),
  caption: v.string(),
  videoPrompt: v.string(),
};

export default defineSchema({
  theories: defineTable({
    visitorId: v.string(),
    brief: v.string(),
    productUrl: v.union(v.string(), v.null()),
    status: theoryStatus,
    problem: v.optional(v.string()),
    searches: v.optional(v.array(v.string())),
    videosSeen: v.optional(v.number()),
  }).index("by_visitor", ["visitorId"]),

  breakouts: defineTable({ theoryId: v.id("theories"), ...breakoutFields }).index("by_theory", [
    "theoryId",
  ]),

  formats: defineTable({ theoryId: v.id("theories"), ...formatFields }).index("by_theory", [
    "theoryId",
  ]),

  scripts: defineTable({
    theoryId: v.id("theories"),
    formatId: v.id("formats"),
    ...scriptFields,
  }).index("by_theory", ["theoryId"]),

  videos: defineTable({
    theoryId: v.id("theories"),
    scriptId: v.id("scripts"),
    prompt: v.string(),
    status: v.union(v.literal("making"), v.literal("ready"), v.literal("failed")),
    problem: v.optional(v.string()),
    jobId: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    costUsd: v.optional(v.number()),
  })
    .index("by_theory", ["theoryId"])
    .index("by_script", ["scriptId"]),

  nicheBreakouts: defineTable({ niche: v.string(), ...measuredFields }).index("by_niche", [
    "niche",
  ]),

  // One row per kind per UTC day. Caps what the whole app can spend.
  usage: defineTable({ day: v.string(), kind: v.string(), count: v.number() }).index(
    "by_day_and_kind",
    ["day", "kind"],
  ),
});
