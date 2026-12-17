// Keep in step with the tiers on patricksilcocks.dev (lib/pricing.ts in that repo).
export const CUSTOM_BUILD_PRICE = "From £495";
export const CUSTOM_BUILD_FEATURES = [
  "Single page: £495–750, live in 3–5 days",
  "Up to 6 pages with booking, forms or payments: £1,250–2,500, live in 7–10 days",
  "Copy drafted for you, plus 2 rounds of amends",
  "Built personally, not auto-generated",
  "Free call, quote within 24 hours",
  // Word joiners stop ranges like "£1,250–2,500" splitting across lines
].map((f) => f.replace(/–/g, "\u2060–\u2060"));
export const CUSTOM_BUILD_BLURB =
  "Skip the DIY rebuild. Get a fully custom site from £495.";
