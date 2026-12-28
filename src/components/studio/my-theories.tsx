"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";

export function MyTheories() {
  const visitorId = useVisitorId();
  const theories = useQuery(api.theories.listMine, visitorId ? { visitorId } : "skip");
  if (!theories?.length) return null;
  return (
    <Panel title="Your theories">
      <ul className="-mx-3 grid">
        {theories.map(({ id, brief, status }) => (
          <li key={id}>
            <Link href={`/theory?id=${id}`} className="flex min-h-12 items-center justify-between gap-4 rounded-base px-3 py-2 hover:bg-tile">
              <span className="truncate">{brief}</span>
              {status !== "done" && (
                <span className="shrink-0 text-sm text-muted">{status === "failed" ? "Didn’t finish" : "Working"}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
