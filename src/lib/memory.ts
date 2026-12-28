import { Supermemory } from "supermemory";

/** Each visitor has a separate memory. Without a SUPERMEMORY_API_KEY the agents work, but forget. */
const namespace = (visitorId: string) => `visitor_${visitorId}`;

const client = () => (process.env.SUPERMEMORY_API_KEY ? new Supermemory() : null);

// Remembering should never hold up or break the work itself.
const QUICKLY = { timeoutInSeconds: 4, maxRetries: 0 };

/** What is known about this visitor, as text for a prompt. Null when there is nothing. */
export async function recall(visitorId: string) {
  try {
    const profile = await client()?.profileMarkdown(namespace(visitorId), {}, QUICKLY);
    return profile?.trim()
      ? `What you remember about this person from earlier. It may be outdated, and the request below wins:\n${profile}`
      : null;
  } catch (error) {
    console.error("Recalling memories failed", error);
    return null;
  }
}

/** Saves a short note in plain words. Never pass in other creators' transcripts. */
export async function remember(visitorId: string, id: string, content: string) {
  try {
    await client()?.add(namespace(visitorId), { id, content });
  } catch (error) {
    console.error("Saving a memory failed", error);
  }
}
