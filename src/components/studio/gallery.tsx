"use client";

import { ExternalLink, X } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { MultipleBars } from "@/components/landing/multiple-bars";
import { TikTokPlayer } from "@/components/tiktok-player";
import { buttonVariants } from "@/components/ui/button";
import { count } from "@/lib/format";
import { SaveButton } from "./save-button";
import type { Video } from "./video-card";

type Open = (videos: Video[], index: number) => void;

const GalleryContext = createContext<Open>(() => {});

/** Opens the side gallery at one video, with the rest a scroll away. */
export const useGallery = () => useContext(GalleryContext);

export function GalleryProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ videos: Video[]; index: number; key: number } | null>(null);

  return (
    <GalleryContext value={(videos, index) => setShown({ videos, index, key: (shown?.key ?? 0) + 1 })}>
      {children}
      {shown && <Gallery key={shown.key} videos={shown.videos} first={shown.index} onClose={() => setShown(null)} />}
    </GalleryContext>
  );
}

function Gallery({ videos, first, onClose }: { videos: Video[]; first: number; onClose: () => void }) {
  const [current, setCurrent] = useState(first);
  const feedRef = useRef<HTMLUListElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    feed.children[first]?.scrollIntoView({ block: "start", behavior: "instant" });
    closeRef.current?.focus({ preventScroll: true });

    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.find(({ isIntersecting }) => isIntersecting);
        if (seen) setCurrent([...feed.children].indexOf(seen.target));
      },
      { root: feed, threshold: 0.6 },
    );
    for (const item of feed.children) observer.observe(item);
    return () => observer.disconnect();
  }, [first]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <aside
      aria-label="Video gallery"
      className="fixed inset-0 z-20 flex flex-col bg-card lg:static lg:z-auto lg:w-[400px] lg:shrink-0 lg:border-l lg:border-border"
    >
      <header className="flex items-center justify-between px-4 py-3">
        <div>
          <h2 className="text-lg leading-tight">Video gallery</h2>
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {current + 1} of {videos.length}
          </p>
        </div>
        <button ref={closeRef} type="button" aria-label="Close gallery" onClick={onClose} className={buttonVariants({ variant: "neutral", size: "icon-lg" })}>
          <X />
        </button>
      </header>
      <ul ref={feedRef} className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-contain">
        {videos.map((video, index) => (
          <li key={video.postId} className="flex h-full snap-start flex-col gap-3 px-4 pb-4">
            <div className="min-h-0 flex-1 overflow-hidden rounded-base bg-ink">
              {/* Only the video on screen is loaded, so nothing plays out of sight. */}
              {index === current && (
                <TikTokPlayer postId={video.postId} title={`TikTok by @${video.username}`} autoPlay className="aspect-auto size-full rounded-none" />
              )}
            </div>
            <MultipleBars usual={video.usualPlays} plays={video.plays} />
            <div className="flex items-center justify-between gap-3">
              <a href={video.url} target="_blank" rel="noreferrer" className="flex min-h-11 min-w-0 items-center gap-1.5 text-[15px]">
                <span className="truncate font-medium underline underline-offset-4">@{video.username}</span>
                <span className="shrink-0 text-muted">{count(video.followers)} followers</span>
                <ExternalLink className="size-4 shrink-0" aria-label="Open on TikTok" />
              </a>
              <SaveButton video={video} className="shrink-0 border border-outline" />
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
