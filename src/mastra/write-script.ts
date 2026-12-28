import { z } from "zod";
import { internal } from "../../convex/_generated/api";
import type { ActionCtx } from "../../convex/_generated/server";
import { recall, remember } from "../lib/memory";
import { readProductPage } from "../lib/product-page";
import { writer } from "./agents";

const script = z.object({
  title: z.string().describe("Two to six words"),
  hook: z.string().describe("The opening line, as spoken"),
  shots: z.array(
    z.object({
      seconds: z.number().describe("How long this shot lasts, from 2 to 10. Not its start time"),
      show: z.string(),
      say: z.string(),
    }),
  ),
  caption: z.string(),
  videoPrompt: z.string(),
});

/** `change` is what the visitor wants done differently from the last version. */
export async function writeScript(
  ctx: ActionCtx,
  { formatId, visitorId, change }: { formatId: string; visitorId: string; change: string },
) {
  const { theoryId, brief, productUrl, format, examples, ...ids } = await ctx.runMutation(
    internal.theories.startScript,
    { formatId, visitorId },
  );
  const [page, memories] = await Promise.all([
    productUrl ? readProductPage(productUrl) : null,
    recall(visitorId),
  ]);
  const { object } = await writer.generate(
    [
      memories,
      `Write a script for: ${brief}`,
      change && `They asked for this change from the last version: ${change}`,
      page && `Product page:\n${page}`,
      `Format to reuse:\n${JSON.stringify(format, null, 2)}`,
      `Videos that used it, for structure only:\n${JSON.stringify(examples, null, 2)}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    { structuredOutput: { schema: script } },
  );
  await ctx.runMutation(internal.theories.addScript, { theoryId, formatId: ids.formatId, ...object });
  await remember(
    visitorId,
    `script_${crypto.randomUUID()}`,
    [
      `Chose the video format "${format.name}" for: ${brief}.`,
      `Already has a script called "${object.title}" that opens with: "${object.hook}"`,
      change && `Script preference, in their words: ${change}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );
}
