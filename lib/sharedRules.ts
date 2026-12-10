// Rule wording shared by the free scan and the full report, so the same site gets the same
// verdict on these rules in both. Edit here, not in the individual prompts.

export const RULE_1 = `Rule 1 — Google can tell what your page is about
The H1 is the page's main heading: the first line beginning with "# " in the scraped content (check it against the screenshot if one is provided). It is in the page body, not in the head tags.
PASS: The H1 describes what the business does, who it helps, or what outcome the customer receives — not just the business name or a generic greeting. An outcome-focused headline that makes the service clearly inferrable also passes (e.g. "Find out why your website isn't getting calls" tells Google this page is about website audits).
FAIL: The H1 is missing, contains only the business name, or is a generic phrase like "Home" or "Welcome" that gives Google no signal about the service.
If no main heading can be found in the scraped content or screenshot, mark as unable_to_assess.`;

export const RULE_3 = `Rule 3 — You use real numbers, not vague claims
PASS: Page contains at least one measurable claim — years trading, jobs completed, response time, price, rating.
FAIL: Page contains only adjectives — experienced, professional, high quality, trusted — with no supporting numbers.`;

export const RULE_4 = `Rule 4 — There's one clear thing for visitors to do
PASS: One button or link is visually dominant in the top section of the page.
FAIL: Two or more buttons or links compete at equal prominence in the top section.
NOTE: If only one button exists on the entire page, treat as pass regardless of position. This rule is about competing options, not button placement.
NOTE: If the hero section has two competing buttons but one of them repeats consistently as the dominant action throughout the rest of the page, treat that repeated action as the primary action and pass — naming the dominant button in the finding. Example: "Directions" and "See Our Menu" in the hero, but "See Our Menu" appearing four more times below = clear primary action = pass.`;

export const RULE_7 = `Rule 7 — At least one real customer quote is on your homepage
PASS: At least one customer quote with a name attached appears on the homepage.
FAIL: No customer quotes appear on the homepage.`;

export const RULE_13 = `Rule 13 — Contact details are visible the moment the page loads

Before assessing, classify the business into one of these seven categories. If a BUSINESS INDUSTRY classification is provided, use it — it takes precedence over inference from the page. Otherwise, infer from the content:

URGENT/TRADE — plumber, electrician, roofer, locksmith, drainage, boiler, pest control, glazier, skip hire, emergency services of any kind. Visitors are often in crisis. A phone number in the header is non-negotiable. Email alone fails.

APPOINTMENT-BASED PROFESSIONAL — solicitor, accountant, architect, therapist, physio, dentist, financial advisor, consultant, surveyor. Phone or email visible in the header both pass. ALSO PASS if a prominent "Let's talk", "Book a consultation", "Get in touch", or equivalent direct contact button appears in the top navigation or header, even if no phone number or email is shown.

LOCAL RETAIL WITH PHYSICAL PREMISES — clothes shop, furniture store, florist, gift shop, jeweller, hardware store, garden centre, or any shop customers visit. Address, opening hours, or a Google Maps link in the header or top section passes. Phone or email also passes.

HOSPITALITY AND FOOD SERVICE — restaurant, café, pub, hotel, takeaway, catering company, wedding venue. A booking link, phone number, address, or opening hours visible in the top section passes. At least one must be present.

E-COMMERCE / ONLINE RETAIL — online shop with no physical premises. A contact page link, email address, or live chat passes. No phone required. Fail only if there is no contact route at all.

PORTFOLIO / CREATIVE SERVICES — photographer, videographer, interior designer, graphic designer, web designer, design-led architect, artist. Email or contact form link in the header or top section passes. Phone not required.

CONSUMER WEB APP / SAAS — web application, software tool, or subscription service with no expectation of personal contact before use. A support email, help link, or contact page link passes. A missing phone number must not fail this rule. Fail only if no contact route of any kind exists.

If the business type is genuinely unclear, default to APPOINTMENT-BASED PROFESSIONAL. The finding must name the business type and what is or isn't present.`;
