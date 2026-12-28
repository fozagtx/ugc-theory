"use client";

import { ConvexError } from "convex/values";
import { useState } from "react";

/** The sentence Convex wrote for the visitor, or a general one. */
export function problemOf(error: unknown) {
  return error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : "That didn’t go through. Try again.";
}

/** Runs a Convex function. Resolves to null when it fails, and says why in `problem`. */
export function useRun<Args, Result>(fn: (args: Args) => Promise<Result>) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(args: Args): Promise<{ value: Result } | null> {
    setBusy(true);
    setProblem(null);
    try {
      return { value: await fn(args) };
    } catch (error) {
      setProblem(problemOf(error));
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, problem, setProblem, run };
}
