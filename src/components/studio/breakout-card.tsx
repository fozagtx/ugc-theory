import { MultipleBars } from "@/components/landing/multiple-bars";
import { TikTokPlayer } from "@/components/tiktok-player";
import { count } from "@/lib/format";

type Props = {
  breakout: { postId: string; url: string; username: string; followers: number; plays: number; usualPlays: number };
};

export function BreakoutCard({ breakout }: Props) {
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
