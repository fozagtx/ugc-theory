import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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
  chats: defineTable({ visitorId: v.string(), title: v.string() }).index("by_visitor", [
    "visitorId",
  ]),

  messages: defineTable({
    chatId: v.id("chats"),
    role: v.union(v.literal("user"), v.literal("agent")),
    text: v.string(),
    /** Agent replies only. */
    status: v.optional(v.union(v.literal("working"), v.literal("done"), v.literal("failed"))),
    steps: v.optional(v.array(v.string())),
    finishedAt: v.optional(v.number()),
    /** The search whose breakouts this reply shows. */
    searchId: v.optional(v.id("searches")),
  }).index("by_chat", ["chatId"]),

  // Shared by all visitors, so asking for the same niche twice costs nothing.
  searches: defineTable({
    niche: v.string(),
    queries: v.array(v.string()),
    videosSeen: v.number(),
    breakouts: v.array(v.object(measuredFields)),
    /** Set when the videos came from this visitor's library, which nobody else may see. */
    visitorId: v.optional(v.string()),
  }).index("by_visitor_and_niche", ["visitorId", "niche"]),

  // Each visitor's library.
  saves: defineTable({
    visitorId: v.string(),
    niche: v.string(),
    postId: v.string(),
    video: v.object(measuredFields),
  }).index("by_visitor_and_post", ["visitorId", "postId"]),

  // What stays true of a video, kept once for every search it turns up in.
  posts: defineTable({
    postId: v.string(),
    coverId: v.optional(v.id("_storage")),
    /** Null when the video has no captions. */
    transcript: v.optional(v.union(v.string(), v.null())),
  }).index("by_post", ["postId"]),

  formats: defineTable({
    chatId: v.id("chats"),
    messageId: v.id("messages"),
    ...formatFields,
  }).index("by_chat", ["chatId"]),

  scripts: defineTable({
    chatId: v.id("chats"),
    messageId: v.id("messages"),
    ...scriptFields,
  }).index("by_chat", ["chatId"]),

  videos: defineTable({
    chatId: v.id("chats"),
    scriptId: v.id("scripts"),
    prompt: v.string(),
    status: v.union(v.literal("making"), v.literal("ready"), v.literal("failed")),
    problem: v.optional(v.string()),
    jobId: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    costUsd: v.optional(v.number()),
  })
    .index("by_chat", ["chatId"])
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
