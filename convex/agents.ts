"use node";

import { Mastra } from "@mastra/core";
import { InMemoryStore } from "@mastra/core/storage";
import { AssemblyAI } from "assemblyai";
import { ConvexError, v } from "convex/values";
import { analyst, scout, writer } from "../src/mastra/agents";
import { findFormats as findFormatsWorkflow } from "../src/mastra/find-formats";
import { writeScript as write } from "../src/mastra/write-script";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";

// Convex accepts 5 MiB of arguments for a Node.js action.
const MAX_AUDIO_BYTES = 4_000_000;

/** The sentence meant for the visitor, if the error carries one. */
function reasonOf(error: unknown) {
  const data = (error as { data?: unknown } | null)?.data;
  return typeof data === "string" ? data : null;
}

export const findFormats = internalAction({
  args: {
    theoryId: v.id("theories"),
    visitorId: v.string(),
    brief: v.string(),
    productUrl: v.union(v.string(), v.null()),
  },
  handler: async (ctx, inputData) => {
    const mastra = new Mastra({
      agents: { scout, analyst, writer },
      workflows: { findFormats: findFormatsWorkflow(ctx) },
      // A run finishes within this action, and its results are saved in Convex.
      storage: new InMemoryStore(),
    });
    const run = await mastra.getWorkflow("findFormats").createRun();
    const result = await run.start({ inputData });
    if (result.status === "success") return;

    const error = result.status === "failed" ? result.error : new Error(result.status);
    console.error("Finding formats failed", error);
    await ctx.runMutation(internal.theories.update, {
      id: inputData.theoryId,
      status: "failed",
      problem: reasonOf(error) ?? "Something went wrong on our side. Try again.",
    });
  },
});

export const writeScript = action({
  args: { formatId: v.string(), visitorId: v.string(), change: v.string() },
  handler: async (ctx, args) => {
    if (args.change.length > 300) throw new ConvexError("Keep the change under 300 characters.");
    try {
      await write(ctx, args);
    } catch (error) {
      console.error("Writing a script failed", error);
      throw new ConvexError(reasonOf(error) ?? "The script could not be written. Try again.");
    }
  },
});

export const transcribe = action({
  args: { visitorId: v.string(), audio: v.bytes() },
  handler: async (ctx, { visitorId, audio }): Promise<string> => {
    if (audio.byteLength > MAX_AUDIO_BYTES) throw new ConvexError("The recording is too long.");
    const apiKey = process.env.ASSEMBLYAI_API_KEY;
    if (!apiKey) throw new ConvexError("Voice input is not set up yet.");
    await ctx.runMutation(internal.theories.startRecording, { visitorId });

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
