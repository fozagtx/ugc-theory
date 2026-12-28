import type { Metadata } from "next";
import { Browse } from "@/components/studio/browse";
import { Shell } from "@/components/studio/shell";

export const metadata: Metadata = { title: "Browse" };

export default function BrowsePage() {
  return (
    <Shell>
      <Browse />
    </Shell>
  );
}
