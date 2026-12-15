import { after, NextRequest, NextResponse } from "next/server";
import { calculateGrade } from "@/lib/grading";
import { scanRatelimit } from "@/lib/rateLimit";
import { isPrivateUrl } from "@/lib/validateUrl";
import { runJsonPrompt, SCAN_MODEL } from "@/lib/claude";
import { extractHead, extractOgImage, fetchScreenshot, firecrawl } from "@/lib/scrape";
import { RULE_1, RULE_3, RULE_4, RULE_7, RULE_13 } from "@/lib/sharedRules";
import { incrementScanCount } from "@/lib/scanCounter";

export const maxDuration = 120;

const STAGE1_SYSTEM_PROMPT = `You are a conversion expert giving a local business owner a quick, free first look at their homepage. They are not technical. Check the page against these 5 rules only, be strict, and base every verdict on what is actually on the page.

If a screenshot is provided, treat it as the truth for what a visitor sees — the scraped text often misses headers and phone numbers rendered by JavaScript.

${RULE_1}

${RULE_3}

${RULE_4}

${RULE_7}

${RULE_13}

HOW TO WRITE THE RESULT — this is a short scorecard, not a report:
- Every rule goes in exactly one of passes, fails, or unable_to_assess. Use unable_to_assess only when the rule truly cannot be checked, not when the evidence is weak.
- finding: ONE sentence, 25 words at most. Quote or name the actual thing on the page (the heading, the button text, the number). No second sentence, no explanation of why the rule matters — the page shows that separately.
- headline: ONE sentence, 20 words at most, naming this site's biggest strength or problem.
- biggest_win: the single change that would most improve enquiries, in at most 2 short sentences (35 words in total). Say exactly what to change, using their copy where possible.
- Plain English throughout. Never use jargon such as H1, title tag, meta, CTA, hero, above the fold, or conversion — say "main heading", "button", "top of the page" instead.`;

const SCAN_RESULT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "passes", "fails", "unable_to_assess", "biggest_win"],
  properties: {
    headline: { type: "string" },
    passes: { $ref: "#/$defs/results" },
    fails: { $ref: "#/$defs/results" },
    unable_to_assess: { $ref: "#/$defs/results" },
    biggest_win: { type: "string" },
  },
  $defs: {
    results: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["rule", "finding"],
        properties: {
          rule: { type: "integer", enum: [1, 3, 4, 7, 13] },
          finding: { type: "string" },
        },
      },
    },
  },
};


export async function POST(req: NextRequest) {
  try {
    // Rate limit by IP
    if (scanRatelimit) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "anonymous";
      const { success, reset } = await scanRatelimit.limit(ip);
      if (!success) {
        const retryAfter = Math.ceil((reset - Date.now()) / 1000);
        return NextResponse.json(
          { error: "Too many scans — please wait before trying again." },
          { status: 429, headers: { "Retry-After": String(retryAfter) } }
        );
      }
    }

    const { url, email } = await req.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Normalise URL
    let targetUrl = url.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    // Validate it looks like a real URL and isn't a private/internal host
    try {
      new URL(targetUrl);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    if (isPrivateUrl(targetUrl)) {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    // Scrape with Firecrawl — rawHtml keeps <head> (the cleaned "html" format strips it)
    let scrapeResult;
    try {
      scrapeResult = await firecrawl.scrape(targetUrl, {
        formats: ["markdown", "rawHtml", "screenshot"],
        maxAge: 0, // always fetch the live page — owners re-scan right after fixing their site
      });
    } catch {
      return NextResponse.json(
        { error: "Could not fetch that URL. Please check it and try again." },
        { status: 422 }
      );
    }

    const pageContent = scrapeResult.markdown ?? "";
    if (pageContent.length < 50) {
      return NextResponse.json(
        {
          error:
            "The page returned very little content — it may be behind a login or block scrapers.",
        },
        { status: 422 }
      );
    }

    const rawHtml = scrapeResult.rawHtml ?? "";
    const ogImage = scrapeResult.metadata?.ogImage ?? extractOgImage(rawHtml);
    const headContent = extractHead(rawHtml);
    const headSection = headContent
      ? `\n\nPAGE HEAD TAGS (title, meta description, and other metadata):\n${headContent}`
      : "";

    // Truncate to keep tokens manageable for the free scan
    const truncated = pageContent.slice(0, 30000); // ~7.5k tokens: covers most homepages in full
    const screenshot = await fetchScreenshot(scrapeResult.screenshot ?? null, "scan");

    const scanUserText = `Here is the scraped homepage content for ${targetUrl}:${headSection}\n\n${truncated}`;
    const analysis = await runJsonPrompt({
      model: SCAN_MODEL,
      system: STAGE1_SYSTEM_PROMPT,
      maxTokens: 16000,
      effort: "medium",
      schema: SCAN_RESULT_SCHEMA,
      logTag: "scan",
      content: screenshot
        ? [
            {
              type: "image",
              source: { type: "base64", media_type: screenshot.mediaType, data: screenshot.data },
            },
            {
              type: "text",
              text: `The image above is a screenshot of the homepage. Use it to verify header content — phone numbers, CTAs, nav items — that may not appear in the markdown below.\n\n${scanUserText}`,
            },
          ]
        : scanUserText,
    }) as {
      score: number;
      out_of: number;
      grade: string;
      passes?: unknown[];
      fails?: unknown[];
    };

    analysis.score = (analysis.passes ?? []).length;
    analysis.out_of = (analysis.passes ?? []).length + (analysis.fails ?? []).length;
    analysis.grade = calculateGrade(analysis.score, analysis.out_of);

    // Count only scans that produced a result; runs after the response is sent
    after(incrementScanCount);

    return NextResponse.json({
      url: targetUrl,
      email: email ?? null,
      analysis,
      og_image: ogImage,
    });
  } catch (err) {
    console.error("Scan error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
