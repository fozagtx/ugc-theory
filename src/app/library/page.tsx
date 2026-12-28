import type { Metadata } from "next";
import { Library } from "@/components/studio/library";
import { Shell } from "@/components/studio/shell";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <Shell>
      <Library />
    </Shell>
  );
}
