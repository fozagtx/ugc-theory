"use client";

import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { type Dispatch, type FormEvent, type Ref, type SetStateAction, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel, Problem } from "@/components/ui/panel";
import { VoiceButton } from "./voice-button";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { useRun } from "./use-run";

type Props = {
  brief: string;
  setBrief: Dispatch<SetStateAction<string>>;
  briefRef: Ref<HTMLTextAreaElement>;
};

export function NewTheory({ brief, setBrief, briefRef }: Props) {
  const router = useRouter();
  const visitorId = useVisitorId();
  const { busy, problem, setProblem, run } = useRun(useMutation(api.theories.create));
  const [productUrl, setProductUrl] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!visitorId) return;
    const created = await run({ visitorId, brief, productUrl });
    if (created) router.push(`/theory?id=${created.value}`);
  }

  return (
    <Panel>
      <PageTitle>Find a format</PageTitle>
      <form onSubmit={onSubmit} className="mt-6 grid gap-5">
        <div>
          <Label htmlFor="brief">Your product or niche</Label>
          <textarea
            id="brief"
            ref={briefRef}
            rows={3}
            required
            minLength={3}
            maxLength={500}
            value={brief}
            onChange={(event) => setBrief(event.target.value)}
            aria-describedby="brief-hint"
            className="mt-2 block w-full rounded-base border border-outline bg-card px-3 py-2.5 text-base focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:outline-hidden"
          />
          <p id="brief-hint" className="mt-1.5 text-sm text-muted">
            For example: instant protein coffee for people who skip breakfast
          </p>
        </div>
        <div>
          <Label htmlFor="product-url">Product page (optional)</Label>
          <Input
            id="product-url"
            type="url"
            placeholder="https://"
            value={productUrl}
            onChange={(event) => setProductUrl(event.target.value)}
            className="mt-2 h-12"
          />
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg" disabled={busy}>
              {busy ? "Starting…" : "Find formats"}
            </Button>
            <VoiceButton
              disabled={busy}
              onError={setProblem}
              onTranscript={(text) =>
                setBrief((current) => `${current.trim()} ${text}`.trim().slice(0, 500))
              }
            />
          </div>
          <Problem>{problem}</Problem>
        </div>
      </form>
    </Panel>
  );
}
