"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ago } from "@/lib/format";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { Composer } from "./composer";
import { useGallery } from "./gallery";
import { SaveAllButton } from "./save-button";
import { ScriptCard } from "./script-card";
import { useRun } from "./use-run";
import { VideoCard } from "./video-card";

export type Message = NonNullable<FunctionReturnType<typeof api.chats.view>>[number];

const IDEAS = [
  "Find me breakout videos for protein coffee",
  "What UGC formats are working for skincare right now?",
  "Find breakouts for a study app, then write me a script",
];

export function Chat() {
  const router = useRouter();
  const chatId = useSearchParams().get("chat");
  const visitorId = useVisitorId();
  const messages = useQuery(api.chats.view, chatId && visitorId ? { id: chatId, visitorId } : "skip");
  const { busy, problem, setProblem, run } = useRun(useMutation(api.chats.send));
  const isWorking = messages?.at(-1)?.status === "working";

  async function send(text: string) {
    if (!visitorId) return false;
    const sent = await run({ visitorId, chatId, text });
    if (!sent) return false;
    if (!chatId) router.push(`/studio?chat=${sent.value}`);
    return true;
  }

  // Bring a new question to the top, so its answer has the whole screen to grow into.
  const lastQuestionRef = useRef<HTMLParagraphElement>(null);
  const messageCount = messages?.length ?? 0;
  useEffect(() => {
    if (messageCount) lastQuestionRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [messageCount]);

  const composer = (
    <Composer
      key={chatId}
      onSend={send}
      busy={busy || isWorking}
      problem={problem}
      setProblem={setProblem}
      placeholder={chatId ? "Ask a follow-up" : "Find me breakout videos for…"}
    />
  );

  if (!chatId) {
    return (
      <main className="flex h-full flex-col items-center overflow-y-auto px-4 py-10 sm:justify-center">
        <div className="w-full max-w-2xl">
          <h1 className="text-center text-4xl leading-none sm:text-6xl">What’s your niche?</h1>
          <div className="mt-8">{composer}</div>
          <ul className="mt-4 grid gap-2">
            {IDEAS.map((idea) => (
              <li key={idea}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void send(idea)}
                  className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-base border border-border bg-card px-4 py-2 text-left hover:bg-tile disabled:opacity-60"
                >
                  {idea} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>
    );
  }

  const lastQuestion = messages?.findLast(({ role }) => role === "user")?._id;
  return (
    <main className="flex h-full flex-col">
      <h1 className="sr-only">Chat</h1>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="mx-auto grid max-w-3xl gap-6 py-6">
          {messages === null && <p className="text-muted">There is no chat at this link, or it was started in another browser.</p>}
          {messages?.map((message) =>
            message.role === "user" ? (
              <p
                key={message._id}
                ref={message._id === lastQuestion ? lastQuestionRef : undefined}
                className="max-w-[85%] scroll-mt-6 justify-self-end rounded-[20px] bg-main px-4 py-3 whitespace-pre-wrap wrap-anywhere"
              >
                {message.text}
              </p>
            ) : (
              <Reply key={message._id} message={message} canAct={!busy && !isWorking} onAsk={send} />
            ),
          )}
          {isWorking && <div aria-hidden="true" className="h-[40dvh]" />}
        </div>
      </div>
      {messages !== null && (
        <div className="px-4 pb-4 sm:px-6">
          <div className="mx-auto max-w-3xl">{composer}</div>
        </div>
      )}
    </main>
  );
}

type ReplyProps = { message: Message; canAct: boolean; onAsk: (text: string) => Promise<boolean> };

function Reply({ message, canAct, onAsk }: ReplyProps) {
  const openGallery = useGallery();
  const { search, formats, scripts, steps = [], status } = message;
  const videos = (search?.breakouts ?? []).map((video) => ({
    ...video,
    niche: search!.niche,
    searchId: search!.id,
  }));

  return (
    <div className="grid min-w-0 gap-5">
      {status === "working" ? (
        <ol role="status" className="grid gap-1.5">
          {(steps.length ? steps : ["Thinking"]).map((step, index, all) => (
            <li key={index} className={index === all.length - 1 ? "font-medium" : "text-muted"}>
              {step}
              {index === all.length - 1 && "…"}
            </li>
          ))}
        </ol>
      ) : (
        steps.length > 0 && (
          <details className="text-muted">
            <summary className="w-fit cursor-pointer">
              Worked for {Math.max(1, Math.round(((message.finishedAt ?? message._creationTime) - message._creationTime) / 1000))} seconds
            </summary>
            <ol className="mt-2 grid gap-1">
              {steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </details>
        )
      )}

      {message.text && (
        <p role={status === "failed" ? "alert" : undefined} className={`text-[17px] leading-relaxed whitespace-pre-wrap ${status === "failed" ? "text-red" : ""}`}>
          {message.text}
        </p>
      )}

      {search && (
        <section aria-label={`Breakouts for ${search.niche}`}>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4">
            {videos.map((video, index) => (
              <li key={video.postId}>
                <VideoCard video={video} onOpen={() => openGallery(videos, index)} />
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {!search.isSaved && (
              <>
                <SaveAllButton videos={videos} />
                <Button variant="neutral" disabled={!canAct} onClick={() => void onAsk(`Check again for ${search.niche}`)}>
                  <RefreshCw aria-hidden="true" /> Check again
                </Button>
              </>
            )}
            <Button disabled={!canAct} onClick={() => void onAsk("What formats do these videos use?")}>
              Find the formats
            </Button>
            <p className="text-sm text-muted">
              {search.isSaved
                ? "From your library"
                : `Picked from ${search.videosSeen} videos, checked ${ago(search.checkedAt)}`}
            </p>
          </div>
        </section>
      )}

      {formats.length > 0 && (
        <ul className="grid gap-4">
          {formats.map((format) => (
            <li key={format._id} className="grid gap-5 rounded-[28px] border border-border bg-card p-5 sm:grid-cols-[9rem_1fr]">
              {format.example.cover && (
                // eslint-disable-next-line @next/next/no-img-element -- the site is exported, so there is no image optimiser
                <img src={format.example.cover} alt="" className="aspect-[9/14] w-full rounded-base object-cover max-sm:hidden" />
              )}
              <div className="min-w-0 sm:last:col-start-2">
                <h3 className="text-2xl leading-tight">{format.name}</h3>
                <p className="mt-1 text-muted">{format.summary}</p>
                <p className="mt-3 rounded-base bg-tile p-3 font-medium">“{format.hook}”</p>
                <details className="mt-3">
                  <summary className="w-fit cursor-pointer font-medium">Steps, and why it probably worked</summary>
                  <ol className="mt-2 grid gap-2">
                    {format.beats.map((beat) => (
                      <li key={beat.name}>
                        <span className="font-medium">{beat.name}.</span> <span className="text-muted">{beat.what}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 text-muted">{format.why}</p>
                </details>
                <Button className="mt-4" disabled={!canAct} onClick={() => void onAsk(`Write me a script with the “${format.name}” format`)}>
                  Use this format <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {scripts.map((script) => (
        <ScriptCard key={script._id} script={script} />
      ))}
    </div>
  );
}
