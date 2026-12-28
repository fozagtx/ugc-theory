import { createStep, createWorkflow } from "@mastra/core/workflows";
import { ConvexError } from "convex/values";
import { z } from "zod";
import { internal } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { ActionCtx } from "../../convex/_generated/server";
import { BREAKOUT_MULTIPLE, shortlist, usualPlays } from "../lib/breakouts";
import { recall, remember } from "../lib/memory";
import { readProductPage } from "../lib/product-page";
import { recentPosts, searchTikTok, transcriptOf } from "../lib/tiktok";
import { analyst, scout } from "./agents";

const TO_MEASURE = 12;
const TO_KEEP = 6;

const theoryId = z.custom<Id<"theories">>((id) => typeof id === "string");

const brief = z.object({
  theoryId,
  visitorId: z.string(),
  brief: z.string(),
  productUrl: z.string().nullable(),
});

const video = z.object({
  postId: z.string(),
  url: z.string(),
  username: z.string(),
  secUid: z.string(),
  description: z.string(),
  plays: z.number(),
  likes: z.number(),
  followers: z.number(),
  seconds: z.number(),
  postedAt: z.string(),
});

const breakout = video
  .omit({ secUid: true })
  .extend({ usualPlays: z.number(), multiple: z.number(), transcript: z.string().nullable() });

/** The results that worked. Fails only when none did. */
async function settle<T>(what: string, work: Promise<T>[]) {
  const results = await Promise.allSettled(work);
  const failures = results.filter((result) => result.status === "rejected");
  for (const { reason } of failures) console.error(`${what} failed`, reason);
  if (work.length && failures.length === work.length) throw failures[0].reason;
  return results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
}

const formats = z.object({
  formats: z.array(
    z.object({
      name: z.string().describe("Two to five words"),
      summary: z.string().describe("One sentence"),
      hook: z.string(),
      why: z.string(),
      beats: z.array(z.object({ name: z.string(), what: z.string() })),
      postIds: z.array(z.string()),
    }),
  ),
});

/** Finds breakouts and explains them, writing to the theory as it goes. */
export function findFormats(ctx: ActionCtx) {
  const plan = createStep({
    id: "plan",
    inputSchema: brief,
    outputSchema: z.object({ theoryId, brief: z.string(), searches: z.array(z.string()) }),
    execute: async ({ inputData: { theoryId, visitorId, brief, productUrl } }) => {
      const [page, memories] = await Promise.all([
        productUrl ? readProductPage(productUrl) : null,
        recall(visitorId),
      ]);
      const { object } = await scout.generate(
        [memories, `Product or niche: ${brief}`, page && `Product page:\n${page}`]
          .filter(Boolean)
          .join("\n\n"),
        { structuredOutput: { schema: z.object({ searches: z.array(z.string()) }) } },
      );
      const searches = object.searches.slice(0, 4);
      await ctx.runMutation(internal.theories.update, { id: theoryId, status: "searching", searches });
      await remember(
        visitorId,
        theoryId,
        `Wants UGC videos for: ${brief}${productUrl ? ` (${productUrl})` : ""}`,
      );
      return { theoryId, brief, searches };
    },
  });

  const search = createStep({
    id: "search",
    inputSchema: plan.outputSchema,
    outputSchema: z.object({ theoryId, brief: z.string(), candidates: z.array(video) }),
    execute: async ({ inputData: { theoryId, brief, searches } }) => {
      const found = (await settle("TikTok search", searches.map(searchTikTok))).flat();
      await ctx.runMutation(internal.theories.update, {
        id: theoryId,
        status: "measuring",
        videosSeen: new Set(found.map(({ postId }) => postId)).size,
      });
      return { theoryId, brief, candidates: shortlist(found, TO_MEASURE) };
    },
  });

  const measure = createStep({
    id: "measure",
    inputSchema: search.outputSchema,
    outputSchema: z.object({ theoryId, brief: z.string(), breakouts: z.array(breakout) }),
    execute: async ({ inputData: { theoryId, brief, candidates } }) => {
      const measured = await settle(
        "Reading a creator's posts",
        candidates.map(async ({ secUid, ...video }) => {
          const usual = usualPlays({ secUid, ...video }, await recentPosts(secUid));
          if (!usual) return null;
          return { ...video, usualPlays: usual, multiple: video.plays / usual, transcript: null };
        }),
      );
      const breakouts = measured
        .filter((video) => video !== null)
        .filter(({ multiple }) => multiple >= BREAKOUT_MULTIPLE)
        .sort((a, b) => b.multiple - a.multiple)
        .slice(0, TO_KEEP);
      if (!breakouts.length) {
        throw new ConvexError("No breakout videos turned up. Try a broader niche.");
      }
      await ctx.runMutation(internal.theories.addBreakouts, { theoryId, breakouts });
      await ctx.runMutation(internal.theories.update, { id: theoryId, status: "listening" });
      return { theoryId, brief, breakouts };
    },
  });

  const listen = createStep({
    id: "listen",
    inputSchema: measure.outputSchema,
    outputSchema: measure.outputSchema,
    execute: async ({ inputData: { theoryId, brief, breakouts } }) => {
      // Many videos have no captions, so a missing transcript never stops the search.
      const heard = await Promise.all(
        breakouts.map(async (breakout) => {
          const transcript = await transcriptOf(breakout.url).catch((error) => {
            console.error("Reading a transcript failed", error);
            return null;
          });
          if (transcript) {
            await ctx.runMutation(internal.theories.addTranscript, {
              theoryId,
              postId: breakout.postId,
              transcript,
            });
          }
          return { ...breakout, transcript };
        }),
      );
      await ctx.runMutation(internal.theories.update, { id: theoryId, status: "explaining" });
      return { theoryId, brief, breakouts: heard };
    },
  });

  const explain = createStep({
    id: "explain",
    inputSchema: listen.outputSchema,
    outputSchema: z.object({ theoryId }),
    execute: async ({ inputData: { theoryId, brief, breakouts } }) => {
      const evidence = breakouts.map(({ postId, description, plays, usualPlays, seconds, transcript }) => ({
        postId,
        description,
        plays,
        usualPlays,
        seconds,
        transcript: transcript?.slice(0, 3_000) ?? null,
      }));
      const { object } = await analyst.generate(
        `The user's product or niche: ${brief}\n\nBreakout videos:\n${JSON.stringify(evidence, null, 2)}`,
        { structuredOutput: { schema: formats } },
      );

      const known = new Set(breakouts.map(({ postId }) => postId));
      const backed = object.formats
        .map((format) => ({ ...format, postIds: format.postIds.filter((id) => known.has(id)) }))
        .filter(({ postIds }) => postIds.length)
        .slice(0, 3);
      if (!backed.length) {
        throw new ConvexError("These breakouts share no format worth reusing. Try another niche.");
      }
      await ctx.runMutation(internal.theories.addFormats, { theoryId, formats: backed });
      return { theoryId };
    },
  });

  return createWorkflow({
    id: "find-formats",
    inputSchema: brief,
    outputSchema: explain.outputSchema,
  })
    .then(plan)
    .then(search)
    .then(measure)
    .then(listen)
    .then(explain)
    .commit();
}
