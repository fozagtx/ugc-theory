import Link from "next/link";
import { Footer } from "@/components/landing/footer";
import { MultipleBars } from "@/components/landing/multiple-bars";
import { TikTokPlayer } from "@/components/tiktok-player";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { times } from "@/lib/format";

/** A real result. "Usual" is the median of the creator's other recent posts that day. */
const FOUND = {
  postId: "7669040479341710606",
  url: "https://www.tiktok.com/@tradwifelyss/video/7669040479341710606",
  plays: 812_200,
  usual: 806,
};

const STEPS = [
  {
    name: "Say what you sell",
    body: "Type it, record it, or add a link to your product page.",
  },
  {
    name: "See what broke out",
    body: "Each video is compared with what its creator usually gets, so big accounts don’t win by default.",
  },
  {
    name: "Make your version",
    body: "Get a script built on the format, and an 8-second video of the opening you can play and download.",
  },
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Wordmark />
        <div className="flex items-center gap-6">
          <a href="#how" className="flex min-h-11 items-center text-[15px] text-muted hover:text-ink max-sm:hidden">
            How it works
          </a>
          <Link href="/studio" className={buttonVariants()}>
            Open studio
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-[1360px] px-4 pt-10 sm:px-6 sm:pt-14">
          <div className="flex flex-col items-center text-center">
            <h1 className="max-w-6xl text-[clamp(2.6rem,6.6vw,6.25rem)] leading-[0.95] tracking-[-0.035em]">
              Find the next breakout UGC format before your competitor does.
            </h1>
            <p className="mt-8 max-w-2xl text-xl leading-normal text-balance text-muted sm:text-2xl">
              UGC Theory finds the TikTok formats beating their creators’ usual views, and rewrites them for your product.
            </p>
            <Link href="/studio" className={buttonVariants({ size: "lg", className: "mt-8" })}>
              Find formats
            </Link>
          </div>

          <div className="mt-12 grid gap-4 rounded-[28px] bg-main p-4 sm:rounded-[44px] sm:p-8 lg:grid-cols-[1fr_20rem]">
            <div className="flex flex-col justify-between gap-10 rounded-[20px] bg-white p-6 sm:rounded-[28px] sm:p-10">
              <h2 className="text-4xl leading-[1.02] sm:text-6xl">
                This coffee video got {times(FOUND.plays / FOUND.usual)} its creator’s usual views.
              </h2>
              <div>
                <MultipleBars usual={FOUND.usual} plays={FOUND.plays} />
                <p className="mt-4 text-sm text-muted">
                  Found by UGC Theory in a search for protein coffee on December 28, 2026.{" "}
                  <a href={FOUND.url} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4">
                    Watch it on TikTok
                  </a>
                </p>
              </div>
            </div>
            <TikTokPlayer
              postId={FOUND.postId}
              title="The protein coffee TikTok by @tradwifelyss"
              className="mx-auto max-w-80 rounded-[20px] sm:rounded-[28px]"
            />
          </div>
        </section>

        <section id="how" className="mx-auto w-full max-w-[1360px] scroll-mt-8 px-4 pt-24 sm:px-6">
          <h2 className="mb-10 text-5xl sm:text-6xl">How it works</h2>
          <ol className="grid gap-4 lg:grid-cols-3">
            {STEPS.map(({ name, body }, index) => (
              <li key={name} className={`rounded-[28px] p-6 sm:p-8 ${index === 1 ? "bg-main" : "border border-border bg-white"}`}>
                <h3 className="text-3xl leading-tight">{name}</h3>
                <p className={`mt-3 text-[17px] ${index === 1 ? "" : "text-muted"}`}>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-[1360px] px-4 py-24 sm:px-6">
          <div className="flex flex-col items-center rounded-[28px] bg-main p-8 text-center sm:p-14">
            <h2 className="max-w-3xl text-5xl leading-[0.95] sm:text-7xl">What’s working in your niche?</h2>
            <Link href="/studio" className={buttonVariants({ size: "lg", className: "mt-8" })}>
              Find formats
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
