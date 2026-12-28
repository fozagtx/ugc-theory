import type { Metadata } from "next";
import { AppPage } from "@/components/studio/app-page";
import { Studio } from "@/components/studio/studio";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <AppPage>
      <Studio />
    </AppPage>
  );
}
