"use client";

import { useRef, useState } from "react";
import { MyTheories } from "./my-theories";
import { NewTheory } from "./new-theory";
import { Niches } from "./niches";

export function Studio() {
  const [brief, setBrief] = useState("");
  const briefRef = useRef<HTMLTextAreaElement>(null);

  return (
    <>
      <NewTheory brief={brief} setBrief={setBrief} briefRef={briefRef} />
      <MyTheories />
      <Niches
        onPick={(niche) => {
          setBrief(niche);
          briefRef.current?.focus({ preventScroll: true });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </>
  );
}
