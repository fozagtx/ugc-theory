"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "../../../convex/_generated/api";
import { BreakoutCard } from "./breakout-card";

/** Real breakouts by niche, so there is something to watch before the first search. */
export function Niches({ onPick }: { onPick: (niche: string) => void }) {
  const niches = useQuery(api.niches.list);
  const [chosen, setChosen] = useState<string | null>(null);
  if (!niches?.length) return null;

  const niche = niches.find(({ name }) => name === chosen) ?? niches[0];
  const measuredOn = new Date(niche.breakouts[0]._creationTime).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });

  return (
    <section className="mt-6">
      <h2 className="text-3xl sm:text-4xl">Breaking out by niche</h2>
      <div role="group" aria-label="Niche" className="mt-4 flex flex-wrap gap-2">
        {niches.map(({ name }) => (
          <Button
            key={name}
            variant={name === niche.name ? "highlight" : "neutral"}
            aria-pressed={name === niche.name}
            onClick={() => setChosen(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="mt-5 mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Found on TikTok and measured on {measuredOn}.</p>
        <Button onClick={() => onPick(niche.name)}>Use this niche</Button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {niche.breakouts.map((breakout) => (
          <li key={breakout._id}>
            <BreakoutCard breakout={breakout} />
          </li>
        ))}
      </ul>
    </section>
  );
}
