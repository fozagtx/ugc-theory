<div align="center">

# UGC Theory

**Be the first to find the next breakout UGC format.**

UGC Theory finds the TikTok formats that beat their creators' usual views, explains how they work, and rewrites them for your product.

[Open the app](https://keen-dragon-819.convex.site)

</div>

![The UGC Theory home page](docs/images/home.webp)

## The problem

Brands and creators copy whatever has the most views. But a million views from a famous account says little about the video: that account always gets a million views.

## The solution

UGC Theory compares each video with what its own creator usually gets. When a small account suddenly gets hundreds of times its normal views, the format is worth studying.

A real result, from a search for protein coffee on December 28, 2026:

| | Views |
| --- | ---: |
| The creator's usual video | 806 |
| [This video](https://www.tiktok.com/@tradwifelyss/video/7669040479341710606) | 812,200 |
| Difference | **1,008x** |

Ask in a chat, in plain words. The answer comes back as videos you can watch, formats and scripts, and you keep going from there.

```text
  YOU ASK                THE DIRECTOR AGENT          YOU GET

  "Find breakouts   -->  asks Scout for searches,    videos in the reply,
   for skincare"         measures what TikTok finds  and a gallery to
                                                     scroll through
  "What formats     -->  asks Analyst, who reads     hooks and steps you
   do these use?"        what the videos say         can reuse

  "Write me a       -->  asks Writer                 a script, and an
   script"                                           8-second AI video
```

## How a breakout is measured

1. Search TikTok four ways and drop anything over a year old, over three minutes, or under 10,000 views.
2. Keep one video per creator, ranked by views against followers.
3. Read each creator's recent posts and take the median views. Posts under two days old don't count.
4. Keep up to nine videos with at least 5 times that median.

"Usual" means the creator's recent posts, so it can differ from what they got when the video went out.

Searches are kept in Convex for a day and shared, so asking for the same niche again is instant and free. "Check again" searches afresh. Browse shows real breakouts for six niches, measured the same way and refreshed every Monday. Change them in `convex/niches.ts`.

Save one video with its bookmark, or a whole search with "Save all". The Library groups them by niche, and the agents can open it too: ask for "my saved skincare videos".

## Built with

- **[treg](https://treg.to)** for TikTok search, creators' posts, transcripts and video generation, through one token.
- **[Mastra](https://mastra.ai)** for the agents. A Director reads each message and calls on three others: Scout picks the searches, Analyst finds the formats, Writer writes the scripts.
- **[OpenServ](https://openserv.ai)** for the model behind every agent: GPT-5.4 Mini with SERV Reasoning.
- **[Convex](https://convex.dev)** for everything on the server: the database, live progress, the agents, video jobs, saved videos and hosting the site itself.
- **[Supermemory](https://supermemory.ai)** so the agents remember each person's product, chosen formats, past scripts and preferences.
- **[Firecrawl](https://firecrawl.dev)** to read product pages.
- **[AssemblyAI](https://assemblyai.com)** for voice input.
- **Next.js** for the pages, exported as plain files.

The design comes from [Loaf](https://github.com/fozagtx/Loaf).

## Run it

Requires Node.js 22.13 or later.

```bash
npm install
npm run dev     # Convex and the app, at http://localhost:3000
```

On a fresh clone, `npm run dev` creates a Convex deployment and writes its URL to `.env.local`. Keys live in Convex, not in a file. Set each one with `npx convex env set NAME`:

| Name | Needed for |
| --- | --- |
| `TREG_TOKEN` | TikTok data and videos |
| `SERV_API_KEY` | The agents, through OpenServ |
| `SUPERMEMORY_API_KEY` | Memory. Without it the agents work, but forget |
| `ASSEMBLYAI_API_KEY` | Voice input |
| `FIRECRAWL_API_KEY` | Optional. Without it, a rate-limited free tier reads product pages |

## Deploy

```bash
npm run deploy
```

This builds the pages, deploys the backend and uploads the site to Convex. Production has its own keys: add `--prod` to `npx convex env set`.

## Costs and limits

A search costs about $0.02 in treg credit, plus model usage. An 8-second video costs about $0.39.

There are no accounts yet. Each browser keeps a private random ID that owns its chats, and daily limits cover the whole app: 200 messages, 40 searches, 80 scripts, 60 recordings and 5 videos. Change them in `convex/limits.ts`.

## Using it fairly

Reuse the format, never someone's footage, face, voice or words. Scripts leave [brackets] where a true detail of your own belongs. Label AI-made videos when you post them.
