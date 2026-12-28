"use client";

import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Problem } from "@/components/ui/panel";
import { ago } from "@/lib/format";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { useGallery } from "./gallery";
import { SaveAllButton } from "./save-button";
import { useRun } from "./use-run";
import { VideoCard } from "./video-card";

/** Real breakouts, refreshed weekly. */
export function Browse() {
  const router = useRouter();
  const visitorId = useVisitorId();
  const openGallery = useGallery();
  const niches = useQuery(api.niches.list);
  const { busy, problem, run } = useRun(useMutation(api.chats.send));
  const [chosen, setChosen] = useState<string | null>(null);

  const shown = niches?.filter(({ name }) => !chosen || name === chosen) ?? [];
  const videos = shown
    .flatMap(({ breakouts }) => breakouts.map((video) => ({ ...video, searchId: null })))
    .sort((a, b) => b.multiple - a.multiple);

  async function ask() {
    if (!visitorId || !chosen) return;
    const sent = await run({ visitorId, chatId: null, text: `Find me breakout videos for ${chosen.toLowerCase()}` });
    if (sent) router.push(`/studio?chat=${sent.value}`);
  }

  return (
    <main className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <h1 className="text-4xl leading-none sm:text-5xl">Breaking out now</h1>
      <div role="group" aria-label="Niche" className="mt-5 flex flex-wrap gap-2">
        {[null, ...(niches ?? []).map(({ name }) => name)].map((name) => (
          <Button key={name} variant={name === chosen ? "highlight" : "neutral"} aria-pressed={name === chosen} onClick={() => setChosen(name)}>
            {name ?? "All niches"}
          </Button>
        ))}
      </div>
      <div className="my-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p className="text-muted">
          {videos.length > 0 && `${videos.length} videos, checked ${ago(Math.min(...videos.map((video) => video._creationTime)))}`}
        </p>
        {chosen && (
          <div className="flex flex-wrap gap-2">
            <SaveAllButton videos={videos} />
            <Button disabled={busy} onClick={() => void ask()}>
              Ask about {chosen.toLowerCase()}
            </Button>
          </div>
        )}
      </div>
      <Problem>{problem}</Problem>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-4 gap-y-7">
        {videos.map((video, index) => (
          <li key={video._id}>
            <VideoCard video={video} onOpen={() => openGallery(videos, index)} />
          </li>
        ))}
      </ul>
    </main>
  );
}
