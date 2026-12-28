import { Play } from "lucide-react";
import { ago, count, times } from "@/lib/format";
import type { Id } from "../../../convex/_generated/dataModel";
import { SaveButton } from "./save-button";

export type Video = {
  postId: string;
  url: string;
  username: string;
  description: string;
  followers: number;
  plays: number;
  usualPlays: number;
  multiple: number;
  postedAt: string;
  cover: string | null;
  opening: string | null;
  niche: string;
  /** The chat search it came from, or null in Browse and the library. */
  searchId: Id<"searches"> | null;
};

/** A thumbnail that opens the gallery, with the numbers that make it a breakout. */
export function VideoCard({ video, onOpen }: { video: Video; onOpen: () => void }) {
  return (
    <div className="relative">
      <button type="button" onClick={onOpen} className="group flex w-full cursor-pointer flex-col text-left">
        <span className="relative block aspect-[9/14] w-full overflow-hidden rounded-base bg-ink text-white">
          {video.cover && (
            // eslint-disable-next-line @next/next/no-img-element -- the site is exported, so there is no image optimiser
            <img src={video.cover} alt="" loading="lazy" className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none" />
          )}
          <span className="absolute top-2.5 left-2.5 rounded-full bg-main px-2.5 py-1 text-sm font-medium text-ink tabular-nums">
            {times(video.multiple)} usual
          </span>
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink">
            <Play className="size-3.5 fill-current" aria-hidden="true" /> Watch
          </span>
        </span>
        <span className="mt-2.5 flex justify-between gap-2 text-sm text-muted">
          <span className="truncate">@{video.username}</span>
          <span className="shrink-0">{ago(video.postedAt)}</span>
        </span>
        <span className="mt-0.5 font-medium tabular-nums">
          {count(video.plays)} views
          <span className="font-normal text-muted">, usually {count(video.usualPlays)}</span>
        </span>
        <span className="mt-1 line-clamp-2 text-sm text-muted">
          {video.opening ? `“${video.opening}…”` : video.description}
        </span>
      </button>
      <SaveButton video={video} className="absolute top-2 right-2" />
    </div>
  );
}
