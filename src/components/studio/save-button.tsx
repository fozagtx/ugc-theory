"use client";

import { useMutation, useQuery } from "convex/react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import type { Video } from "./video-card";

/** Which videos are saved, and how to change that. */
function useLibrary() {
  const visitorId = useVisitorId();
  const saved = useQuery(api.library.savedIds, visitorId ? { visitorId } : "skip");
  const save = useMutation(api.library.save);
  const remove = useMutation(api.library.remove);

  return {
    isReady: Boolean(saved),
    isSaved: ({ postId }: Video) => Boolean(saved?.includes(postId)),
    async toggle(videos: Video[], keep: boolean) {
      if (!visitorId || !videos.length) return;
      const postIds = videos.map(({ postId }) => postId);
      const [{ searchId, niche }] = videos;
      await (keep ? save({ visitorId, searchId, niche, postIds }) : remove({ visitorId, postIds }));
    },
  };
}

/** Saves or removes one video. */
export function SaveButton({ video, className }: { video: Video; className?: string }) {
  const { isReady, isSaved, toggle } = useLibrary();
  const saved = isSaved(video);
  return (
    <button
      type="button"
      disabled={!isReady}
      aria-pressed={saved}
      aria-label={`Save @${video.username}’s video`}
      onClick={() => void toggle([video], !saved)}
      className={cn("flex size-11 cursor-pointer items-center justify-center rounded-full text-ink", saved ? "bg-main" : "bg-white hover:bg-tile", className)}
    >
      <Bookmark className={cn("size-5", saved && "fill-current")} aria-hidden="true" />
    </button>
  );
}

/** Saves every video in one search, or in one niche. */
export function SaveAllButton({ videos }: { videos: Video[] }) {
  const { isReady, isSaved, toggle } = useLibrary();
  const allSaved = isReady && videos.every(isSaved);
  return (
    <Button variant={allSaved ? "highlight" : "neutral"} disabled={!isReady} aria-pressed={allSaved} onClick={() => void toggle(videos, !allSaved)}>
      <Bookmark className={cn(allSaved && "fill-current")} aria-hidden="true" />
      {allSaved ? "All saved" : "Save all"}
    </Button>
  );
}
