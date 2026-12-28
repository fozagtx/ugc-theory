import type { Metadata } from "next";
import { Suspense } from "react";
import { TheoryView } from "@/components/studio/theory-view";

export const metadata: Metadata = { title: "Theory" };

export default function TheoryPage() {
  return (
    <Suspense fallback={null}>
      <TheoryView />
    </Suspense>
  );
}
