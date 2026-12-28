import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-xl p-6 pt-24">
      <h1 className="text-4xl">Page not found</h1>
      <Link href="/studio" className={buttonVariants({ className: "mt-6" })}>
        Open studio
      </Link>
    </main>
  );
}
