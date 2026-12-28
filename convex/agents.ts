"use node";

import { AssemblyAI } from "assemblyai";
import { ConvexError, v } from "convex/values";
import { recall } from "../src/lib/memory";
import { createDirector, describeState, reasonOf } from "../src/mastra/director";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";

// Convex accepts 5 MiB of arguments for a Node.js action.
const MAX_AUDIO_BYTES = 4_000_000;

/** The model sometimes says the same line twice in one answer. */
function withoutRepeats(text: string) {
  const said = new Set<string>();
  return text
    .split("\n")
    .filter((line) => !line.trim() || (!said.has(line.trim()) && said.add(line.trim())))
    .join("\n")
    .trim();
}

/** Answers one chat message. Steps and cards appear on the page as they are saved. */
export const reply = internalAction({
  args: { chatId: v.id("chats"), messageId: v.id("messages") },
  handler: async (ctx, { chatId, messageId }) => {
    try {
      const known = await ctx.runQuery(internal.chats.context, { chatId });
      const memories = await recall(known.visitorId, known.history.at(-1)?.text ?? "");
      const director = createDirector({ ctx, chatId, messageId, known });
      const { text } = await director.generate(
        known.history.map(({ role, text }) => ({
          role: role === "user" ? ("user" as const) : ("assistant" as const),
          content: text,
        })),
        {
          maxSteps: 8,
          context: [
            { role: "system", content: `This chat so far:\n${describeState(known)}` },
            ...(memories ? [{ role: "system" as const, content: memories }] : []),
          ],
        },
      );
      const answer = withoutRepeats(text);
      if (!answer) throw new Error("The director returned no text");
      await ctx.runMutation(internal.chats.finish, { messageId, status: "done", text: answer });
    } catch (error) {
      console.error("Replying failed", error);
      await ctx.runMutation(internal.chats.finish, {
        messageId,
        status: "failed",
        text: reasonOf(error) ?? "Something went wrong on our side. Try again.",
      });
    }
  },
});

export const transcribe = action({
  args: { visitorId: v.string(), audio: v.bytes() },
  handler: async (ctx, { visitorId, audio }): Promise<string> => {
    if (audio.byteLength > MAX_AUDIO_BYTES) throw new ConvexError("The recording is too long.");
    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) throw new ConvexError("Voice input is not set up yet.");
    await ctx.runMutation(internal.chats.payForRecording, { visitorId });

    try {
      const transcript = await new AssemblyAI({ apiKey }).transcripts.transcribe(
        {
          audio: new Uint8Array(audio),
          speech_models: ["assemblyai-stt-3-7", "universal-2"],
          language_detection: true,
        },
        { pollingInterval: 500, pollingTimeout: 50_000 },
      );
      if (transcript.status === "error") throw new Error(transcript.error);
      return transcript.text?.trim() ?? "";
    } catch (error) {
      console.error("Transcription failed", error);
      throw new ConvexError("Could not transcribe that. Try again.");
    }
  },
});
