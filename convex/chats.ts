import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  type QueryCtx,
  query,
} from "./_generated/server";
import { spend } from "./limits";
import { withDetails } from "./posts";
import { formatFields, scriptFields } from "./schema";

// A reply takes a minute or two. Convex does not retry an action that dies.
const GIVE_UP_AFTER_MS = 10 * 60 * 1000;
const MESSAGES_TO_REMEMBER = 12;

/** The random ID a browser keeps to itself. Holding it is what makes a chat yours. */
export function checkVisitor(visitorId: string) {
  if (!/^[0-9a-f-]{36}$/.test(visitorId)) throw new ConvexError("Reload the page to start.");
}

export async function ownChat(ctx: QueryCtx, chatId: Id<"chats">, visitorId: string) {
  const chat = await ctx.db.get(chatId);
  if (!chat || chat.visitorId !== visitorId) throw new ConvexError("Chat not found.");
  return chat;
}

export const list = query({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    const chats = await ctx.db
      .query("chats")
      .withIndex("by_visitor", (q) => q.eq("visitorId", visitorId))
      .order("desc")
      .take(50);
    return chats.map(({ _id, title }) => ({ id: _id, title }));
  },
});

export const view = query({
  args: { id: v.string(), visitorId: v.string() },
  handler: async (ctx, args) => {
    const chatId = ctx.db.normalizeId("chats", args.id);
    const chat = chatId && (await ctx.db.get(chatId));
    if (!chat || chat.visitorId !== args.visitorId) return null;

    const [messages, formats, scripts, videos] = await Promise.all([
      ctx.db.query("messages").withIndex("by_chat", (q) => q.eq("chatId", chatId)).collect(),
      ctx.db.query("formats").withIndex("by_chat", (q) => q.eq("chatId", chatId)).collect(),
      ctx.db.query("scripts").withIndex("by_chat", (q) => q.eq("chatId", chatId)).collect(),
      ctx.db.query("videos").withIndex("by_chat", (q) => q.eq("chatId", chatId)).collect(),
    ]);
    const clips = await Promise.all(
      videos.map(async ({ _id, scriptId, status, problem, storageId }) => ({
        _id,
        scriptId,
        status,
        problem,
        url: storageId ? await ctx.storage.getUrl(storageId) : null,
      })),
    );
    return Promise.all(
      messages.map(async (message) => {
        const search = message.searchId && (await ctx.db.get(message.searchId));
        return {
          ...message,
          search: search
            ? {
                id: search._id,
                niche: search.niche,
                isSaved: Boolean(search.visitorId),
                checkedAt: search._creationTime,
                videosSeen: search.videosSeen,
                breakouts: await withDetails(ctx, search.breakouts),
              }
            : null,
          formats: await Promise.all(
            formats
              .filter(({ messageId }) => messageId === message._id)
              .map(async (format) => ({
                ...format,
                example: (await withDetails(ctx, [{ postId: format.postIds[0] }]))[0],
              })),
          ),
          scripts: scripts
            .filter(({ messageId }) => messageId === message._id)
            .map((script) => ({
              ...script,
              clips: clips.filter(({ scriptId }) => scriptId === script._id),
            })),
        };
      }),
    );
  },
});

export const send = mutation({
  args: { visitorId: v.string(), chatId: v.union(v.string(), v.null()), text: v.string() },
  handler: async (ctx, args): Promise<Id<"chats">> => {
    checkVisitor(args.visitorId);
    const text = args.text.trim();
    if (!text || text.length > 2_000) {
      throw new ConvexError("Messages can be up to 2,000 characters.");
    }

    let chatId = args.chatId ? ctx.db.normalizeId("chats", args.chatId) : null;
    if (args.chatId && !chatId) throw new ConvexError("Chat not found.");
    if (chatId) {
      const { _id } = await ownChat(ctx, chatId, args.visitorId);
      const last = await ctx.db
        .query("messages")
        .withIndex("by_chat", (q) => q.eq("chatId", _id))
        .order("desc")
        .first();
      if (last?.status === "working") throw new ConvexError("Wait for the current reply to finish.");
    }

    await spend(ctx, "messages");
    chatId ??= await ctx.db.insert("chats", {
      visitorId: args.visitorId,
      title: text.replace(/\s+/g, " ").slice(0, 60),
    });
    await ctx.db.insert("messages", { chatId, role: "user", text });
    const messageId = await ctx.db.insert("messages", {
      chatId,
      role: "agent",
      text: "",
      status: "working",
      steps: [],
    });
    await ctx.scheduler.runAfter(0, internal.agents.reply, { chatId, messageId });
    await ctx.scheduler.runAfter(GIVE_UP_AFTER_MS, internal.chats.giveUp, { messageId });
    return chatId;
  },
});

/** What the agents know when a message arrives. */
export const context = internalQuery({
  args: { chatId: v.id("chats") },
  handler: async (ctx, { chatId }) => {
    const chat = await ctx.db.get(chatId);
    if (!chat) throw new Error("The chat is gone");
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_chat", (q) => q.eq("chatId", chatId))
      .collect();
    const searchId = messages.findLast((message) => message.searchId)?.searchId;
    const formats = await ctx.db
      .query("formats")
      .withIndex("by_chat", (q) => q.eq("chatId", chatId))
      .collect();
    const scripts = await ctx.db
      .query("scripts")
      .withIndex("by_chat", (q) => q.eq("chatId", chatId))
      .collect();
    return {
      visitorId: chat.visitorId,
      history: messages
        .filter(({ text }) => text)
        .slice(-MESSAGES_TO_REMEMBER)
        .map(({ role, text }) => ({ role, text })),
      search: searchId ? await ctx.db.get(searchId) : null,
      formats,
      scripts: scripts.map(({ title, hook, shots }) => ({ title, hook, shots })),
    };
  },
});

export const addStep = internalMutation({
  args: { messageId: v.id("messages"), step: v.string() },
  handler: async (ctx, { messageId, step }) => {
    const message = await ctx.db.get(messageId);
    if (message) await ctx.db.patch(messageId, { steps: [...(message.steps ?? []), step] });
  },
});

export const showSearch = internalMutation({
  args: { messageId: v.id("messages"), searchId: v.id("searches") },
  handler: (ctx, { messageId, searchId }) => ctx.db.patch(messageId, { searchId }),
});

export const finish = internalMutation({
  args: {
    messageId: v.id("messages"),
    status: v.union(v.literal("done"), v.literal("failed")),
    text: v.string(),
  },
  handler: (ctx, { messageId, ...result }) =>
    ctx.db.patch(messageId, { ...result, finishedAt: Date.now() }),
});

export const giveUp = internalMutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, { messageId }) => {
    const message = await ctx.db.get(messageId);
    if (message?.status !== "working") return;
    await ctx.db.patch(messageId, {
      status: "failed",
      text: "That took too long. Try again.",
      finishedAt: Date.now(),
    });
  },
});

const place = { chatId: v.id("chats"), messageId: v.id("messages") };

export const addFormats = internalMutation({
  args: { ...place, formats: v.array(v.object(formatFields)) },
  handler: async (ctx, { chatId, messageId, formats }) => {
    const ids = [];
    for (const format of formats) {
      ids.push(await ctx.db.insert("formats", { chatId, messageId, ...format }));
    }
    return ids;
  },
});

export const payForScript = internalMutation({
  args: {},
  handler: (ctx) => spend(ctx, "scripts"),
});

export const addScript = internalMutation({
  args: { ...place, ...scriptFields },
  handler: async (ctx, script) => {
    await ctx.db.insert("scripts", script);
  },
});

export const payForRecording = internalMutation({
  args: { visitorId: v.string() },
  handler: async (ctx, { visitorId }) => {
    checkVisitor(visitorId);
    await spend(ctx, "recordings");
  },
});
