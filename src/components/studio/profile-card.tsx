"use client";

import { useMutation } from "convex/react";
import { Shuffle } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Problem } from "@/components/ui/panel";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { Avatar } from "./avatar";
import { useRun } from "./use-run";

type Props = { username: string; joinedAt: number; onClose: () => void };

/** Someone's username and avatar. Opens by itself on the first visit. */
export function ProfileCard({ username, joinedAt, onClose }: Props) {
  const visitorId = useVisitorId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { busy, problem, run } = useRun(useMutation(api.visitors.shuffle));

  useEffect(() => dialogRef.current?.showModal(), []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="profile-name"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent text-ink backdrop:bg-black/40"
    >
      <div className="rounded-[28px] bg-card p-4">
        <Avatar username={username} className="aspect-square w-full rounded-[20px]" />
        <div className="px-2 pt-5 pb-2">
          <h2 id="profile-name" aria-live="polite" className="text-3xl leading-tight wrap-anywhere">
            @{username}
          </h2>
          <p className="mt-1 text-muted">
            Joined {new Date(joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="lg" autoFocus onClick={onClose}>
              Looks good
            </Button>
            <Button variant="neutral" size="lg" disabled={busy} onClick={() => visitorId && void run({ visitorId })}>
              <Shuffle aria-hidden="true" /> New one
            </Button>
          </div>
          <Problem>{problem}</Problem>
          <p className="mt-4 text-sm text-muted">
            Your chats and library are kept in this browser. Clearing its data removes your access to them.
          </p>
        </div>
      </div>
    </dialog>
  );
}
