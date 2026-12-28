"use client";

import { useMutation } from "convex/react";
import { Download } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Problem } from "@/components/ui/panel";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import type { Message } from "./chat";
import { useRun } from "./use-run";

export function ScriptCard({ script }: { script: Message["scripts"][number] }) {
  const visitorId = useVisitorId();
  const { busy, problem, run } = useRun(useMutation(api.videos.create));
  const isMaking = busy || script.clips.some(({ status }) => status === "making");
  const finished = script.clips.filter(({ url }) => url);
  const latest = script.clips.at(-1);

  return (
    <article className="rounded-[28px] border border-border bg-card p-5 sm:p-7">
      <h3 className="text-2xl leading-tight">{script.title}</h3>
      <ol className="mt-4 grid gap-4">
        {script.shots.map((shot, index) => (
          <li key={index} className="grid gap-x-4 gap-y-1 sm:grid-cols-[4rem_1fr]">
            <span className="text-muted tabular-nums">{shot.seconds} sec</span>
            <span>
              {shot.say && <span className="block font-medium">“{shot.say}”</span>}
              <span className="block text-muted">{shot.show}</span>
            </span>
          </li>
        ))}
      </ol>
      <h4 className="mt-5 font-medium">Caption</h4>
      <p className="text-muted">{script.caption}</p>
      <p className="mt-5 rounded-base bg-tile p-4">
        Before you film, fill in any [brackets] and check each claim is true of your product.
      </p>

      {finished.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-4">
          {finished.map((clip) => (
            <li key={clip._id} className="w-full max-w-64">
              <video src={clip.url!} controls playsInline loop preload="metadata" className="aspect-[9/16] w-full rounded-base bg-ink" />
              <a href={clip.url!} download="ugc-theory.mp4" target="_blank" rel="noreferrer" className={buttonVariants({ variant: "neutral", className: "mt-2 w-full" })}>
                <Download aria-hidden="true" /> Download
              </a>
            </li>
          ))}
        </ul>
      )}

      <Button
        variant={finished.length ? "neutral" : "highlight"}
        className="mt-6"
        disabled={isMaking}
        onClick={() => visitorId && void run({ scriptId: script._id, visitorId })}
      >
        {isMaking ? "Making your video…" : finished.length ? "Make another take" : "Make a video of the opening"}
      </Button>
      <p className="mt-2 text-sm text-muted">
        {isMaking
          ? "This takes a few minutes. You can close the page and come back."
          : "8 seconds with sound, made by AI. Uses about $0.39 of treg credit."}
      </p>
      <Problem>{problem ?? (latest?.status === "failed" ? latest.problem : null)}</Problem>
    </article>
  );
}
