"use client";

import { useMutation } from "convex/react";
import { Shuffle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Problem } from "@/components/ui/panel";
import { suggestUsername } from "@/lib/username";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { useRun } from "./use-run";

type Props = {
  /** Null on the first visit, when a username is suggested and has to be claimed. */
  current: string | null;
  onDone: () => void;
};

export function UsernameDialog({ current, onDone }: Props) {
  const visitorId = useVisitorId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [username, setUsername] = useState(() => current ?? suggestUsername());
  const { busy, problem, setProblem, run } = useRun(useMutation(api.visitors.claim));

  useEffect(() => dialogRef.current?.showModal(), []);

  function change(next: string) {
    setProblem(null);
    setUsername(next);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (visitorId && (await run({ visitorId, username }))) onDone();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="username-title"
      onCancel={(event) => {
        event.preventDefault();
        if (current) onDone();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] bg-card p-6 text-ink backdrop:bg-black/40 sm:p-8"
    >
      <h2 id="username-title" className="text-3xl leading-tight">
        {current ? "Change your username" : "Claim your username"}
      </h2>
      <form onSubmit={onSubmit} className="mt-5">
        <div className="flex gap-2">
          <Input
            aria-labelledby="username-title"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            value={username}
            onChange={(event) => change(event.target.value)}
            className="h-14 min-w-0 text-lg"
          />
          <Button variant="neutral" aria-label="Suggest another" className="size-14 shrink-0" onClick={() => change(suggestUsername())}>
            <Shuffle />
          </Button>
        </div>
        <Problem>{problem}</Problem>
        <p className="mt-3 text-[15px] text-muted">
          Your chats and library are kept in this browser. Clearing its data removes your access to them.
        </p>
        <div className="mt-5 flex gap-2">
          <Button type="submit" size="lg" disabled={busy || !username.trim()}>
            {current ? "Save" : "Claim it"}
          </Button>
          {current && (
            <Button variant="neutral" size="lg" onClick={onDone}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </dialog>
  );
}
