import { Wordmark } from "@/components/wordmark";

export function Footer() {
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-[1312px] flex-wrap items-center justify-between gap-4 border-t border-border px-4 py-8 text-sm text-muted sm:px-6">
      <span className="text-ink">
        <Wordmark />
      </span>
      <p>Reuse the format. Never someone’s footage, face or words.</p>
    </footer>
  );
}
