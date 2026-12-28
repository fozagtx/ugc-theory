import { cn } from "@/lib/utils";

type Props = { postId: string; title: string; autoPlay?: boolean; className?: string };

/** TikTok's own player, so views still count for the creator. */
export function TikTokPlayer({ postId, title, autoPlay, className }: Props) {
  return (
    <iframe
      src={`https://www.tiktok.com/player/v1/${postId}?rel=0&description=0${autoPlay ? "&autoplay=1" : ""}`}
      title={title}
      loading="lazy"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      className={cn("aspect-[9/16] w-full rounded-base bg-ink", className)}
    />
  );
}
