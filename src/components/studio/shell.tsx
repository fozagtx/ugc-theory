"use client";

import { useMutation, useQuery } from "convex/react";
import { Bookmark, Menu, SquarePen, TrendingUp, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { cn } from "@/lib/utils";
import { useVisitorId } from "@/lib/visitor";
import { api } from "../../../convex/_generated/api";
import { GalleryProvider } from "./gallery";
import { Avatar } from "./avatar";
import { ProfileCard } from "./profile-card";

/** Sidebar, the page, and the video gallery when it is open. Only the page scrolls. */
export function Shell({ children }: { children: ReactNode }) {
  const visitorId = useVisitorId();
  const me = useQuery(api.visitors.me, visitorId ? { visitorId } : "skip");
  const [menuOpen, setMenuOpen] = useState(false);
  const arrive = useMutation(api.visitors.arrive);
  const [cardOpen, setCardOpen] = useState(false);

  const isNew = me === null;
  useEffect(() => {
    if (!isNew || !visitorId) return;
    arrive({ visitorId }).then(
      () => setCardOpen(true),
      (error) => console.error("Creating a username failed", error),
    );
  }, [isNew, visitorId, arrive]);

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-1.5 md:hidden">
        <Wordmark />
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className={buttonVariants({ variant: "neutral", size: "icon-lg" })}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
      <div
        className={cn("min-h-0 flex-col bg-card p-3 max-md:flex-1 md:flex md:w-64 md:shrink-0 md:border-r md:border-border", menuOpen ? "flex" : "hidden")}
        onClick={(event) => event.target instanceof Element && event.target.closest("a") && setMenuOpen(false)}
      >
        <div className="px-3 max-md:hidden">
          <Wordmark />
        </div>
        <Suspense fallback={null}>
          <Sidebar username={me?.username} onOpenCard={() => setCardOpen(true)} />
        </Suspense>
      </div>
      <GalleryProvider>
        <div className={cn("min-h-0 min-w-0 flex-1", menuOpen && "max-md:hidden")}>{children}</div>
      </GalleryProvider>
      {/* Outside the sidebar, which is hidden on phones and would hide the dialog with it. */}
      {me && cardOpen && <ProfileCard {...me} onClose={() => setCardOpen(false)} />}
    </div>
  );
}

const ITEM = "flex min-h-11 items-center gap-3 rounded-base px-3 hover:bg-tile aria-[current=page]:bg-main";

type SidebarProps = { username: string | undefined; onOpenCard: () => void };

function Sidebar({ username, onOpenCard }: SidebarProps) {
  const pathname = usePathname();
  const chatId = useSearchParams().get("chat");
  const visitorId = useVisitorId();
  const chats = useQuery(api.chats.list, visitorId ? { visitorId } : "skip");
  const isStudio = pathname.startsWith("/studio");

  return (
    <nav aria-label="Studio" className="mt-2 flex min-h-0 flex-1 flex-col">
      <Link href="/studio" aria-current={isStudio && !chatId ? "page" : undefined} className={ITEM}>
        <SquarePen className="size-4" aria-hidden="true" /> New chat
      </Link>
      <Link href="/browse" aria-current={pathname.startsWith("/browse") ? "page" : undefined} className={ITEM}>
        <TrendingUp className="size-4" aria-hidden="true" /> Browse
      </Link>
      <Link href="/library" aria-current={pathname.startsWith("/library") ? "page" : undefined} className={ITEM}>
        <Bookmark className="size-4" aria-hidden="true" /> Library
      </Link>
      {chats && chats.length > 0 && (
        <>
          <h2 className="mt-6 mb-1 px-3 font-sans text-sm font-medium tracking-normal text-muted">Your chats</h2>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {chats.map(({ id, title }) => (
              <li key={id}>
                <Link href={`/studio?chat=${id}`} aria-current={id === chatId ? "page" : undefined} className={ITEM}>
                  <span className="truncate">{title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {username && (
        <button type="button" onClick={onOpenCard} className={cn(ITEM, "mt-auto w-full shrink-0 cursor-pointer text-left")}>
          <Avatar username={username} className="size-8 shrink-0 rounded-full" />
          <span className="truncate">@{username}</span>
        </button>
      )}
    </nav>
  );
}
