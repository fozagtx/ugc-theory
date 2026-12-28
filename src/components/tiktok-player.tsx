import { cn } from "@/lib/utils";

/** TikTok's own player, so views still count for the creator. */
export function TikTokPlayer({ postId, title, className }: { postId: string; title: string; className?: string }) {
  return (
    <iframe
      src={`https://www.tiktok.com/player/v1/${postId}?rel=0&description=0`}
      title={title}
      loading="lazy"
      allow="encrypted-media; fullscreen; picture-in-picture"
      className={cn("aspect-[9/16] w-full rounded-base bg-ink", className)}
    />
  );
}
