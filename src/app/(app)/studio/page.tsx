import type { Metadata } from "next";
import { AppPage } from "@/components/studio/app-page";
import { MyTheories } from "@/components/studio/my-theories";
import { NewTheory } from "@/components/studio/new-theory";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <AppPage>
      <NewTheory />
      <MyTheories />
    </AppPage>
  );
}
