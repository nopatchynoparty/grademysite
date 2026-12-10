import Firecrawl from "@mendable/firecrawl-js";

export const firecrawl = new Firecrawl({ apiKey: process.env.FIRECRAWL_API_KEY ?? "" });

/** <head> minus scripts/styles/links — enough for title/meta assessment without the full HTML. */
export function extractHead(html: string): string {
  const head = html.match(/<head[\s\S]*?<\/head>/i)?.[0];
  if (!head) return "";
  return head
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<link[^>]*>/gi, "")
    .trim()
    .slice(0, 1500);
}

/** og:image from raw HTML — Firecrawl's metadata sometimes misses it. */
export function extractOgImage(html: string): string | null {
  const match =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  return match?.[1] ?? null;
}

export type ScreenshotImage = {
  data: string;
  mediaType: "image/jpeg" | "image/png" | "image/webp";
};

/** Downloads a screenshot for vision input. Returns null on any failure — vision is best-effort. */
export async function fetchScreenshot(url: string | null, logTag: string): Promise<ScreenshotImage | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    const mediaType = ct.includes("png") ? "image/png" : ct.includes("webp") ? "image/webp" : "image/jpeg";
    return { data: Buffer.from(await res.arrayBuffer()).toString("base64"), mediaType };
  } catch {
    console.warn(`[${logTag}] Could not fetch screenshot for vision — continuing without`);
    return null;
  }
}
