"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Check, Download } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { MultipleBars } from "@/components/landing/multiple-bars";
import { TikTokPlayer } from "@/components/tiktok-player";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel, Problem } from "@/components/ui/panel";
import { count, times } from "@/lib/format";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { AppPage } from "./app-page";
import { useRun } from "./use-run";

type Theory = NonNullable<FunctionReturnType<typeof api.theories.view>>;
type Breakout = Theory["breakouts"][number];
type Format = Theory["formats"][number];
type Script = Theory["scripts"][number];
type Video = Theory["videos"][number];

const STEPS = [
  { status: "planning", label: "Choosing what to search for" },
  { status: "searching", label: "Searching TikTok" },
  { status: "measuring", label: "Comparing each video with its creator’s usual views" },
  { status: "listening", label: "Reading what the breakouts say" },
  { status: "explaining", label: "Working out the formats" },
] as const;

/** Updates by itself: the agents write to Convex as they go. */
export function TheoryView() {
  const id = useSearchParams().get("id") ?? "";
  const theory = useQuery(api.theories.view, { id });

  if (theory === undefined) {
    return (
      <AppPage>
        <div aria-hidden="true" className="h-64 rounded-[28px] border border-border bg-card" />
      </AppPage>
    );
  }
  if (theory === null) {
    return (
      <AppPage>
        <Panel>
          <PageTitle>No theory at this link</PageTitle>
          <Link href="/studio" className={buttonVariants({ className: "mt-6" })}>
            Start a new one
          </Link>
        </Panel>
      </AppPage>
    );
  }

  return (
    <AppPage>
      <Panel>
        <PageTitle className="leading-tight wrap-anywhere">{theory.brief}</PageTitle>
        {theory.status === "failed" ? (
          <div className="mt-4">
            <Problem>{theory.problem}</Problem>
            <Link href="/studio" className={buttonVariants({ className: "mt-4" })}>
              Start again
            </Link>
          </div>
        ) : theory.status === "done" ? (
          <p className="mt-3 text-[17px] text-muted">
            {theory.videosSeen} videos seen across {theory.searches?.length} searches: {theory.searches?.join(", ")}.
          </p>
        ) : (
          <Progress theory={theory} />
        )}
      </Panel>

      {theory.formats.map((format) => (
        <FormatPanel key={format._id} format={format} theory={theory} />
      ))}

      {theory.breakouts.length > 0 && (
        <section>
          <h2 className="my-3 text-2xl">
            {theory.breakouts.length === 1 ? "1 breakout" : `${theory.breakouts.length} breakouts`}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {theory.breakouts.map((breakout) => (
              <li key={breakout._id}>
                <BreakoutCard breakout={breakout} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppPage>
  );
}

function Progress({ theory }: { theory: Theory }) {
  const current = STEPS.findIndex(({ status }) => status === theory.status);
  return (
    <ol className="mt-5 grid gap-3">
      {STEPS.map(({ status, label }, index) => (
        <li key={status} aria-current={index === current ? "step" : undefined} className={`flex items-start gap-3 text-[17px] ${index > current ? "text-muted" : ""}`}>
          <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink ${index < current ? "bg-ink text-white" : index === current ? "bg-main" : "border-outline bg-white"}`}>
            {index < current && <Check className="size-3.5" aria-label="Done" />}
          </span>
          <span className={index === current ? "font-medium" : ""}>
            {label}
            {status === "searching" && theory.searches && (
              <span className="block text-[15px] font-normal text-muted">{theory.searches.join(", ")}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

function BreakoutCard({ breakout }: { breakout: Breakout }) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-[28px] border border-border bg-card p-4">
      <TikTokPlayer postId={breakout.postId} title={`TikTok by @${breakout.username}`} />
      <MultipleBars usual={breakout.usualPlays} plays={breakout.plays} />
      <p className="text-[15px] text-muted">
        <a href={breakout.url} target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-4">
          @{breakout.username}
        </a>
        , {count(breakout.followers)} followers
      </p>
    </article>
  );
}

function FormatPanel({ format, theory }: { format: Format; theory: Theory }) {
  const visitorId = useVisitorId();
  const { busy, problem, run } = useRun(useAction(api.agents.writeScript));
  const [change, setChange] = useState("");
  const changeId = useId();
  const scripts = theory.scripts.filter(({ formatId }) => formatId === format._id);
  const evidence = theory.breakouts.filter(({ postId }) => format.postIds.includes(postId));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (visitorId && (await run({ formatId: format._id, visitorId, change }))) setChange("");
  }

  return (
    <Panel as="article">
      <h2 className="text-3xl leading-tight">{format.name}</h2>
      <p className="mt-2 text-[17px] text-muted">{format.summary}</p>
      <p className="mt-5 rounded-base bg-main p-4 font-display text-xl leading-snug font-semibold tracking-[-0.02em] sm:p-5 sm:text-2xl">
        “{format.hook}”
      </p>
      <ol className="mt-5 grid gap-3">
        {format.beats.map((beat) => (
          <li key={beat.name} className="grid gap-x-4 sm:grid-cols-[9rem_1fr]">
            <span className="font-medium">{beat.name}</span>
            <span className="text-muted">{beat.what}</span>
          </li>
        ))}
      </ol>
      <h3 className="mt-6 text-lg">Why it probably worked</h3>
      <p className="mt-1 text-muted">{format.why}</p>
      <p className="mt-3 text-[15px] text-muted">
        Seen in {evidence.map(({ username, multiple }) => `@${username} (${times(multiple)})`).join(", ")}
      </p>

      {scripts.map((script) => (
        <ScriptCard key={script._id} script={script} videos={theory.videos.filter(({ scriptId }) => scriptId === script._id)} />
      ))}

      <form onSubmit={onSubmit} className="mt-6">
        {scripts.length > 0 && (
          <div className="mb-3">
            <Label htmlFor={changeId}>What should change?</Label>
            <Input
              id={changeId}
              maxLength={300}
              placeholder="Less salesy, and film it in a car"
              value={change}
              onChange={(event) => setChange(event.target.value)}
              className="mt-2 h-12"
            />
          </div>
        )}
        <Button type="submit" size="lg" variant={scripts.length ? "neutral" : "default"} disabled={busy}>
          {busy ? "Writing your script…" : scripts.length ? "Write another version" : "Write my version"}
        </Button>
      </form>
      <Problem>{problem}</Problem>
    </Panel>
  );
}

function ScriptCard({ script, videos }: { script: Script; videos: Video[] }) {
  const visitorId = useVisitorId();
  const { busy, problem, run } = useRun(useMutation(api.videos.create));
  const isMaking = videos.some(({ status }) => status === "making");
  const finished = videos.filter(({ url }) => url);
  const latest = videos.at(-1);

  return (
    <section className="mt-6 rounded-base bg-tile p-4 sm:p-6">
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

      {finished.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-4">
          {finished.map((video) => (
            <li key={video._id} className="w-full max-w-64">
              <video src={video.url!} controls playsInline loop preload="metadata" className="aspect-[9/16] w-full rounded-base bg-ink" />
              <a href={video.url!} download="ugc-theory.mp4" target="_blank" rel="noreferrer" className={buttonVariants({ variant: "neutral", className: "mt-2 w-full" })}>
                <Download aria-hidden="true" /> Download
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        <Button
          variant={finished.length ? "neutral" : "highlight"}
          disabled={busy || isMaking}
          onClick={() => visitorId && void run({ scriptId: script._id, visitorId })}
        >
          {busy || isMaking ? "Making your video…" : finished.length ? "Make another take" : "Make a video of the opening"}
        </Button>
        <p className="mt-2 text-sm text-muted">
          {isMaking
            ? "This takes a few minutes. You can close the page and come back."
            : "8 seconds with sound, made by AI. Uses about $0.39 of treg credit."}
        </p>
        <Problem>{problem ?? (latest?.status === "failed" ? latest.problem : null)}</Problem>
      </div>
    </section>
  );
}
