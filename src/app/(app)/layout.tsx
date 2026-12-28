import Link from "next/link";
import { Footer } from "@/components/landing/footer";
import { Wordmark } from "@/components/wordmark";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-[1000px] items-center justify-between gap-3 px-3 py-4 sm:px-6">
        <Wordmark />
        <Link href="/studio" className="flex min-h-11 items-center text-[15px] text-muted hover:text-ink">
          Studio
        </Link>
      </header>
      {children}
      <Footer />
    </>
  );
}
