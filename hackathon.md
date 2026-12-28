# Hackathon log

- **Project:** UGC Theory
- **Event:** Build Break
- **What it does:** Finds the TikTok videos that beat their creators' usual views, explains the repeatable UGC formats behind them, and writes shot-by-shot scripts that reuse those formats for your product.
- **Live app:** https://keen-dragon-819.convex.site
- **Repo:** https://github.com/fozagtx/ugc-theory
- **Frontend:** Convex static hosting
- **Convex deployment:** https://keen-dragon-819.convex.site
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, firecrawl, treg, mastra, assemblyai, supermemory
- **Convex features:** schema, tables, indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, file storage, realtime queries
- **Auth:** none
- **AI models:** gpt-5.4-mini (through OpenServ), assemblyai-stt-3-7, universal-2
- **Started:** 2026-12-28T02:05:56Z
- **Last updated:** 2026-12-28T03:10:55Z

## Partner evidence

- **Convex:** stores chats, searches, formats, scripts, saves and visitors; runs each agent reply as a scheduled action; refreshes Browse with a weekly cron; keeps thumbnails in file storage; and serves the site (`convex/schema.ts`, `convex/chats.ts`, `convex/agents.ts`, `convex/crons.ts`, `src/lib/covers.ts`, `convex/http.ts`, `convex/convex.config.ts`)
- **Firecrawl:** scrapes a visitor's product page to markdown so scripts use its real facts (`src/mastra/director.ts`)
- **Treg:** TikTok video search, creators' recent posts and video transcripts (`src/lib/tiktok.ts`)
- **Mastra:** the Director agent and its tools, plus the Scout, Analyst and Writer agents (`src/mastra/director.ts`, `src/mastra/agents/index.ts`)
- **AssemblyAI:** transcribes microphone recordings for voice input in the chat (`convex/agents.ts`, `src/components/studio/voice-button.tsx`)
- **Supermemory:** remembers each visitor's niches, chosen formats, past scripts and script preferences across chats; optional, the agents still work without its key (`src/lib/memory.ts`, `convex/agents.ts`, `src/mastra/director.ts`)

## Log

### 2026-12-28 - 487d5e8
Built the first version: describe a product and get breakout TikTok videos, the formats behind them, scripts, and an AI video of the opening. Mastra agents did the thinking, treg supplied TikTok data and video generation, Firecrawl read product pages, Supermemory kept each visitor's memory, and AssemblyAI handled voice input (`src/mastra/agents/index.ts`, `src/lib/tiktok.ts`, `src/lib/memory.ts`, `convex/agents.ts`).
Added breakouts by niche, measured against each creator's usual views and refreshed every Monday (`convex/niches.ts`, `convex/crons.ts`, `src/lib/measure.ts`).
Moved every agent to GPT-5.4 Mini through OpenServ (`src/mastra/models.ts`), then stopped scripts from borrowing another product's claims: unknown facts are left as blanks to fill in.
Convex features: schema, indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, file storage, and the static hosting component (`convex/schema.ts`, `convex/http.ts`, `convex/convex.config.ts`).

### 2026-12-28 - 77180fd
Turned the studio into a chat. A Director agent reads each message and picks tools to find breakouts, read transcripts, find formats, write scripts or read a product page. This replaced the first version's fixed steps (`src/mastra/director.ts`, `convex/chats.ts`, `src/components/studio/chat.tsx`).
Searches are cached for a day and shared across visitors, and each video's thumbnail and transcript is kept once (`convex/searches.ts`, `convex/posts.ts`, `src/lib/covers.ts`). Niche breakouts moved to their own Browse page (`src/app/browse/page.tsx`).
Added a Library for saving one video or a whole search, grouped by niche, which the Director can also open (`convex/library.ts`, `src/app/library/page.tsx`).
Removed AI video generation, so scripts are the final output (`convex/schema.ts`, `convex/limits.ts`).

### 2026-12-28 - acec434
Let visitors claim a username, then replaced that with an automatic username and avatar for each visitor, plus a profile card that can shuffle to a new name (`convex/visitors.ts`, `src/components/studio/avatar.tsx`, `src/components/studio/profile-card.tsx`).
There are still no accounts: a private random ID in the browser owns chats and saves. Convex features: a `visitors` table with indexes, a query and mutations (`convex/schema.ts`).
