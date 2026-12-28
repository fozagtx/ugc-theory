import { Firecrawl } from "firecrawl";

/** The product page as Markdown, or null when it can't be read. The brief alone is enough. */
export async function readProductPage(url: string) {
  try {
    const page = await new Firecrawl().scrape(url, { formats: ["markdown"], onlyMainContent: true });
    return page.markdown?.slice(0, 6_000) ?? null;
  } catch (error) {
    console.error("Reading the product page failed", error);
    return null;
  }
}
