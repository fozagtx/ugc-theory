"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Problem } from "@/components/ui/panel";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { useGallery } from "./gallery";
import { useRun } from "./use-run";
import { VideoCard } from "./video-card";

/** Saved videos, grouped by the niche they were found for. */
export function Library() {
  const router = useRouter();
  const visitorId = useVisitorId();
  const openGallery = useGallery();
  const groups = useQuery(api.library.list, visitorId ? { visitorId } : "skip");
  const { busy, problem, run } = useRun(useMutation(api.chats.send));

  async function ask(niche: string) {
    if (!visitorId) return;
    const sent = await run({
      visitorId,
      chatId: null,
      text: `What formats do my saved ${niche} videos use?`,
    });
    if (sent) router.push(`/studio?chat=${sent.value}`);
  }

  return (
    <main className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <h1 className="text-4xl leading-none sm:text-5xl">Library</h1>
      <Problem>{problem}</Problem>
      {groups?.length === 0 && (
        <div className="mt-6">
          <p className="max-w-md text-[17px] text-muted">
            Tap the bookmark on any video, or “Save all” under a search. They’re kept here by niche.
          </p>
          <Link href="/browse" className={buttonVariants({ className: "mt-5" })}>
            Browse breakouts
          </Link>
        </div>
      )}
      {groups?.map(({ niche, videos: saved }) => {
        const videos = saved.map((video) => ({ ...video, niche, searchId: null }));
        return (
          <section key={niche} className="mt-10 first-of-type:mt-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl first-letter:uppercase">
                {niche} <span className="text-muted tabular-nums">{videos.length}</span>
              </h2>
              <Button variant="neutral" disabled={busy} onClick={() => void ask(niche)}>
                Find their formats
              </Button>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-4 gap-y-7">
              {videos.map((video, index) => (
                <li key={video.postId}>
                  <VideoCard video={video} onOpen={() => openGallery(videos, index)} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
