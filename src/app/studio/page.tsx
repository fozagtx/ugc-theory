import type { Metadata } from "next";
import { Suspense } from "react";
import { Chat } from "@/components/studio/chat";
import { Shell } from "@/components/studio/shell";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <Shell>
      <Suspense fallback={null}>
        <Chat />
      </Suspense>
    </Shell>
  );
}
