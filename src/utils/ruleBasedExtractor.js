/**
 * Deterministic fallback extractor for BriefReady.
 *
 * The rules deliberately favour precision over recall: every candidate carries
 * an exact substring from the user's request, and ambiguous single-value slots
 * are left unresolved. This is not intended to understand arbitrary language;
 * it recognises common, explicit ways clients state website requirements.
 */

const RULES = {
  business_name: [
    /\b(?:my|our)\s+business\s*,\s*([A-Z][\p{L}\p{N}.&'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.&'-]*){0,4})(?=\s*,?\s+(?:which|that)\b)/gu,
    /\b(?:my|our|the)\s+(?:business|company|brand|shop|store|restaurant|agency|studio|bakery|clinic|salon|firm)\s+(?:name\s+is|is|called|named)\s+([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4})/gu,
    /\b(?:business|company|brand)\s+name\s*:\s*([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4})/gu,
    /\b(?:business|company|brand)\s+(?:is\s+)?(?:called|named)\s+([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4})/gu,
    /\b(?:a|an|the)\s+(?:[\p{L}\p{N}-]+\s+){0,3}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|firm)\s+(?:called|named)\s+([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4})/gu,
    /\b([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4}),\s+(?:a|an)\s+(?:[\p{L}\p{N}-]+\s+){0,3}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|gym)\b/gu,
    /\bfor\s+(?:my|our)\s+business,\s*([A-Z][\p{L}\p{N}.'&-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'&-]*){0,4})\b/gu,
  ],
  business_offers: [
    /\bwhich\s+is\s+(?:a|an)\s+((?:vegetarian|vegan|organic|home decor|beauty|fitness|digital|design)\s+)?(restaurant|cafe|café|shop|store|agency|studio|bakery|clinic|salon|gym|business)\b/giu,
    /\b(a|an)\s+((?!(?:website|web site|site|online)\b)(?:[\p{L}\p{N}-]+\s+){0,2}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|gym))\b/giu,
    /\b(?:we|I)\s+(?:offer|sell|provide)\s+([^.;\n]+)/giu,
    /\b(?:business|company|brand|bakery|shop|store|restaurant|agency|studio)\s+(?:offers?|sells?|provides?)\s+([^.;\n]+)/giu,
    /\bwhich\s+(?:sells?|offers?|provides?)\s+([^.;,\n]+?)(?=\s+in\b|[.;,\n]|$)/giu,
  ],
  target_audience: [
    /\bpeople\s+who\s+(?:visit|use|buy from|work with)\s+[^.;\n]+?\s+(?:are|is)\s+(?:mainly|mostly|primarily)\s+([\p{L}][\p{L} -]*?)(?=[.;,]|$)/giu,
    /\b(?:for|targeting|aimed at|intended for|designed for)\s+(children|kids|teenagers|students|parents|families|tourists|professionals|businesses|small businesses|freelancers|developers|customers|visitors|[\w -]+ customers)\b/giu,
    /\b(?:target audience|audience)\s*(?:is|:|will be)\s*([^.;\n]+)/giu,
  ],
  location_market: [
    /\b(?:located in|based in|operate(?:s|ing)? in|serve(?:s|ing)? customers? (?:in|across)|customers in|across)\s+([A-Z][\p{L}-]*(?:\s+[A-Z][\p{L}-]*){0,2})/gu,
    /\b(?:in|within)\s+(Manipal|Bengaluru|Bangalore|Mumbai|Delhi|Chennai|Hyderabad|Pune|London|New York|India|the UK|the United States)\b/giu,
  ],
  competitors_inspiration: [
    /\b(?:competitor(?:s)?|inspiration|inspired by|take inspiration from|similar to)\s+(?:is|are|include|from|:)?\s*([^.;\n]+)/giu,
  ],
  primary_goal: [
    /\b(?:want|need)\s+(?:the\s+)?website\s+to\s+(?:just\s+)?(show\s+(?:the\s+)?(?:menu|dishes|products|services))\b/giu,
    /\b(?:main|primary) goal\s*(?:is|:|should be)\s*([^.;\n]+)/giu,
    /\b(?:the goal is to|aim is to|want to)\s+([^.;\n]+)/giu,
  ],
  secondary_goals: [
    /\bsecondary goals?\s*(?:are|include|:)?\s*([^.;\n]+)/giu,
    /\badditionally,?\s+(?:we )?(?:also )?(?:want|need) to\s+([^.;\n]+)/giu,
  ],
  success_measurement: [
    /\b(?:success|performance)\s+(?:will be )?(?:measured|measured by)\s+(?:by\s+)?([^.;\n]+)/giu,
    /\b(?:KPIs?|metrics?)\s*(?:are|include|:)?\s*([^.;\n]+)/giu,
  ],
  main_call_to_action: [
    /\b(?:call to action|CTA)\s*(?:is|:)?\s*([^.;\n]+)/giu,
    /\b(?:visitors|users|customers)\s+(?:should|must)\s+(?:be able to\s+)?(contact us|book|make a reservation|buy|purchase|sign up|register|subscribe|request a quote)\b/giu,
  ],
  number_of_pages: [
    /\b(?:exactly\s+)?(\d{1,2})\s+(?:website\s+)?pages?\b/giu,
    /\b(?:website|site)\s+(?:should have|must have|needs?)\s+(\d{1,2})\s+pages?\b/giu,
  ],
  page_list: [
    /\b(?:pages?\s+(?:should include|must include|needed are|are)|include|with)\s+((?:the\s+)?(?:home|homepage|about|menu|contact|services|products|pricing|gallery|blog|FAQ|checkout|cart|portfolio|testimonials|booking|shop)(?:\s*,?\s*(?:and|&)?\s*(?:the\s+)?(?:home|homepage|about|menu|contact|services|products|pricing|gallery|blog|FAQ|checkout|cart|portfolio|testimonials|booking|shop))*(?:\s+pages?)?)/giu,
    /\b(?:website|site)\s+(?:should have|must have|needs?)\s+([^.;\n]+?)\s+pages?\b/giu,
    /\b(Home|Home,?\s+Menu,?\s+About(?:\s+and\s+Contact)?|Home,?\s+About(?:\s+and\s+Contact)?)\s+pages\b/giu,
  ],
  key_features: [
    /\b(?:features?|functionality)\s+(?:should include|must include|include|needed are|:)\s*([^.;\n]+)/giu,
    /\b(?:customers|users|visitors)\s+(?:must|should|need to)\s+be able to\s+([^.;\n]+)/giu,
    /\b(?:must have|should have|needs? to have|include)\s+(?:a |an )?(gallery|search|filter|booking system|dashboard|user login|live chat|newsletter|blog|shopping cart|wishlist|reviews|testimonials)\b/giu,
  ],
  contact_form: [
    /\b(?:a |the )?(contact form|contact us form|enquiry form|inquiry form)\b/giu,
    /\b(?:form with|contact form with)\s+([^.;\n]+)/giu,
  ],
  online_selling_payments: [
    /\b(?:we\s+)?(?:do not|don't|dont|do\s+not)\s+(?:want|need)\s+(?:any\s+)?(?:online\s+)?payments?\b/giu,
    /\b(?:no|without)\s+(?:online\s+)?payments?\b/giu,
    /\b(?:online selling|e-commerce|ecommerce|online store|shopping cart|checkout|online payments?|payment gateway|accept payments?)\b/giu,
    /\b(?:payments? via|integrate)\s+(Razorpay|Stripe|PayPal|Paytm)\b/giu,
  ],
  content_management: [
    /\b(?:admin panel|admin dashboard|content management system|CMS|manage (?:products|inventory|content|orders) from the admin)\b/giu,
    /\b(?:admin|administrator)\s+(?:can|should be able to|will)\s+([^.;\n]+)/giu,
  ],
  integrations: [
    /\b(?:integrate|integration with|connect(?:ed)? to|integrations? include)\s+([^.;\n]+)/giu,
    /\b(Google Analytics|Google Maps|Google Pay|Stripe|PayPal|Mailchimp)\s+(?:integration|payments?|for\s+(?:payments?|analytics|maps))\b/giu,
    /\bRazorpay\s+integration\b/giu,
  ],
  multiple_languages: [
    /\b(?:in|support|available in|available in multiple languages including)\s+(English(?:\s+and\s+[A-Z][\w-]+)?|Hindi|Kannada|Spanish|French|German|Arabic|Tamil|Telugu|[A-Z][a-z]+ and [A-Z][a-z]+)\b/gu,
    /\b(?:multilingual|multiple languages|more than one language)\b/giu,
  ],
  look_and_feel: [
    /\b(?:should|must)\s+look\s+([\p{L}][\p{L} -]*?)(?=[.;,]|$)/giu,
    /\b(?:look and feel|design style|design should be|style should be)\s*(?:is|:)?\s*([^.;\n]+)/giu,
    /\b((?:modern|simple|beautiful|nice|professional|attractive|creative|stunning|user-friendly|premium|elegant|minimalistic|minimalist|visually appealing)(?:\s*,?\s*(?:and|or)?\s*(?:modern|simple|beautiful|nice|professional|attractive|creative|stunning|user-friendly|premium|elegant|minimalistic|minimalist|visually appealing))*)\s+(?:design|style|look|website)\b/giu,
    /\b(?:a|an)\s+((?:modern|visually stunning|user-friendly|premium|elegant|minimalistic|beautiful|attractive)(?:\s*,?\s*(?:and|or)?\s*(?:modern|visually stunning|user-friendly|premium|elegant|minimalistic|beautiful|attractive))*)\s+(?:e-commerce|website|site)\b/giu,
  ],
  colour_palette: [
    /\b(?:primary colou?rs?|colou?r palette)\s*(?:are|is|:)?\s*((?:(?:pastel\s+)?(?:green|white|black|blue|red|yellow|purple|orange|pink|brown|beige|grey|gray))(?:\s*(?:,|and|&)\s*(?:(?:pastel\s+)?(?:green|white|black|blue|red|yellow|purple|orange|pink|brown|beige|grey|gray))){0,4})\b/giu,
    /\buse\s+((?:(?:pastel\s+)?(?:green|white|black|blue|red|yellow|purple|orange|pink|brown|beige|grey|gray))(?:\s*(?:,|and|&)\s*(?:(?:pastel\s+)?(?:green|white|black|blue|red|yellow|purple|orange|pink|brown|beige|grey|gray))){0,4})\s+as\s+(?:the\s+)?primary colou?rs?\b/giu,
  ],
  logo_brand_assets: [
    /\b(?:use|include|provide|we have)\s+(?:our |the )?(logo|brand assets|existing logo|brand guidelines)\b/giu,
    /\b(?:logo|brand assets|brand guidelines)\s+(?:will be provided|are provided|is attached)\b/giu,
  ],
  fonts: [
    /\b(?:font|fonts|typography)\s*(?:should be|:|is|use)?\s*(Arial|Roboto|Inter|Poppins|Montserrat|Open Sans|Lato|Georgia|Times New Roman)\b/giu,
    /\buse\s+(Arial|Roboto|Inter|Poppins|Montserrat|Open Sans|Lato|Georgia|Times New Roman)\s+fonts?\b/giu,
    /\b(?:the )?(Arial|Roboto|Inter|Poppins|Montserrat|Open Sans|Lato|Georgia|Times New Roman)\s+font\b/giu,
  ],
  reference_websites: [
    /\b(?:reference website|website reference|inspiration website|similar to)\s*(?:is|:)?\s*(https?:\/\/[^\s,;]+|[\w.-]+\.[a-z]{2,}(?:\/[^\s,;]*)?)/giu,
  ],
  mobile_tablet_support: [
    /\b(?:responsive|mobile[- ]friendly|mobile and desktop|mobile,? tablet(?: and desktop)?|desktop and mobile|work on (?:both )?mobile and desktop)\b/giu,
  ],
  text_supplier: [
    /\b(?:images?\s+and\s+)?(?:writing|text|content)\s+will\s+be\s+provided\s+by\s+([A-Za-z][\p{L}.'-]*(?:\s+[A-Za-z][\p{L}.'-]*){0,2})\b/giu,
    /\b(?:I|we|client|you)\s+(?:will )?(?:write|provide|supply)\s+(?:the )?(?:(?:website|product) )?(?:text|content|copy|descriptions)\b/giu,
    /\bprovide\s+the product photographs and (product descriptions)\b/giu,
    /\b(?:content|text|copy|descriptions)\s+(?:will be provided by|is supplied by)\s+(me|us|the client|the business)\b/giu,
  ],
  images_video_supplier: [
    /\bimages?\s+(?:and\s+writing\s+)?will\s+be\s+provided\s+by\s+([A-Za-z][\p{L}.'-]*(?:\s+[A-Za-z][\p{L}.'-]*){0,2})\b/giu,
    /\b(?:I|we|client|you)\s+(?:will )?(?:provide|supply)\s+(?:the )?(?:(?:product|website) )?(?:images|photos|photographs|videos|visuals)\b/giu,
    /\b(?:I|we|client|you)\s+(?:will )?(?:provide|supply)\s+(?:the )?(?:website )?(?:text and )?(?:images|photos|photographs|videos)\b/giu,
    /\b(?:images|photos|photographs|videos)\s+(?:will be provided by|are supplied by)\s+(me|us|the client|the business)\b/giu,
  ],
  copywriting: [
    /\b(?:copywriting|content writing|write the website content|professional copy)\b/giu,
    /\b(?:need|require|want)\s+(?:you to )?(?:write|create|help (?:us )?write)\s+(?:the )?(?:(?:website|homepage) )?(?:content|copy|text)\b/giu,
    /\bneed assistance writing the (?:homepage|website) content\b/giu,
  ],
  content_ready_date: [
    /\b(?:content|text|images|assets)\s+(?:will be )?(?:ready|available|provided)\s+(?:by|on)\s+([\w ,/-]+?)(?=[.;,]|$)/giu,
  ],
  legal_pages: [
    /\b(privacy policy|terms and conditions|terms of service|cookie policy|refund policy|legal pages?)\b/giu,
  ],
  platform_tech_stack: [
    /\b(?:use|built with|built using|developed in|tech stack(?: is)?|platform(?: is)?|frontend(?: is| uses?)?|backend(?: is| uses?)?|database(?: is| uses?)?)\s+(React(?:\.js)?|Next\.js|Vue(?:\.js)?|Angular|WordPress|Shopify|Webflow|Wix|HTML\s*\/\s*CSS|Node\.js|Express(?:\.js)?|MongoDB|PostgreSQL|MySQL|Django|Laravel|PHP|Python)\b/giu,
    /\b(?:with|using|and)\s+(Node\.js|Express(?:\.js)?|MongoDB|PostgreSQL|MySQL)\b/giu,
  ],
  domain_name: [
    /\b(?:domain(?: name)?(?: is|:)?|use the domain)\s+([\w-]+\.[a-z]{2,}(?:\.[a-z]{2,})?)/giu,
    /\b(?:need|require|include|arrange|handle)\s+(domain registration)\b/giu,
  ],
  hosting: [
    /\b(?:host(?:ing)?(?: on| with| provider is)?|deploy(?:ed)? on)\s+(Vercel|Netlify|AWS|Amazon Web Services|Hostinger|GoDaddy|Bluehost|DigitalOcean|Firebase)\b/giu,
    /\b(?:need|require|include|arrange|handle)\s+(hosting(?: setup)?)\b/giu,
    /,\s*(hosting(?: setup)?)\b/giu,
  ],
  seo: [
    /\b(?:SEO|search engine optimisation|search engine optimization|meta tags|sitemap for search engines)\b/giu,
  ],
  analytics: [
    /\b(?:Google Analytics|GA4|analytics tracking|website analytics|Plausible Analytics)\b/giu,
  ],
  accessibility_browser_support: [
    /\b(?:WCAG(?:\s*\d(?:\.\d)?)?|accessibility compliant|screen reader support|keyboard navigation|support (?:for )?(?:Chrome|Firefox|Safari|Edge)|all major browsers)\b/giu,
  ],
  security_performance: [
    /\b(?:SSL|HTTPS|two[- ]factor authentication|2FA|data encryption|secure login|fast loading|page speed|performance optimisation|performance optimization|under \d+ seconds)\b/giu,
  ],
  budget: [
    /\b(?:I|we)\s+have\s+(?:an?\s+)?(unlimited|flexible)\s+budget\b/giu,
    /\b(?:budget|cost|price|pay)\s*(?:is|of|:|around|about|up to)?\s*((?:₹|Rs\.?\s?|INR\s?)(?:\d[\d,]*(?:\.\d{1,2})?)|(?:\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s?(?:rupees|INR|USD|dollars|euros|pounds))\b/giu,
    /\b(?:budget|cost)\s*(?:is|:)?\s*(flexible|not decided|to be discussed|unlimited)\b/giu,
    /\b(?:ideally\s+)?around\s+((?:₹|Rs\.?\s?|INR\s?)(?:\d[\d,]*(?:\.\d{1,2})?)|(?:\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?)\b/giu,
  ],
  deadline: [
    /\b(?:before|by)\s+((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\b/giu,
    /\b(?:deadline|due date|deliver(?:ed)? by|finish(?:ed)? by|complete by|launch by)\s*(?:is|:|of)?\s*(\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/giu,
    /\b(?:by|before)\s+(\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\b/giu,
  ],
  milestones: [
    /\b(?:milestones?|first draft|prototype|review date|launch date)\s*(?:are|include|:|is)?\s*([^.;\n]+)/giu,
  ],
  payment_terms: [
    /\b(?:payment terms?|payment schedule|advance payment|deposit)\s*(?:are|is|:)?\s*([^.;\n]+)/giu,
    /\b(?:\d+%\s+(?:advance|upfront|on completion|after delivery)|\d+\s+(?:instalments|installments))\b/giu,
  ],
  rush_priority: [
    /\b(?:urgent|rush|high priority|ASAP|as soon as possible|time-sensitive)\b/giu,
  ],
  main_contact: [
    /\b(?:main contact|point of contact|contact person)\s*(?:is|:)?\s*([A-Z][\p{L}.'-]*(?:\s+[A-Z][\p{L}.'-]*){0,2})/gu,
  ],
  communication_channel: [
    /\b(?:communicate|communication|updates|contact me)\s+(?:via|through|on|by)\s+(email|WhatsApp|Slack|Microsoft Teams|phone|Zoom|電話)\b/giu,
    /\b(?:preferred )?communication method is\s+(email|WhatsApp|Slack|Microsoft Teams|phone|Zoom)\b/giu,
    /\b(email|WhatsApp|Slack|Microsoft Teams|Zoom)\s+(?:updates|communication)\b/giu,
  ],
  revision_rounds: [
    /\b(\d+|one|two|three|four|five|six)\s+rounds? of revisions?\b/giu,
    /\b(?:revisions?|revision rounds?)\s*(?:are|:|limited to)?\s*(\d+)\b/giu,
  ],
  approval_process: [
    /\b(?:approval process|approved by|reviewed by|sign[- ]off by)\s*(?:is|:|will be)?\s*([^.;\n]+)/giu,
  ],
  definition_of_done: [
    /\b(?:considered done|definition of done|complete when|finished when|project is complete when)\s*(?:is|:)?\s*([^.;\n]+)/giu,
  ],
  post_launch_support: [
    /\b(?:post[- ]launch support|maintenance|support after launch|ongoing support)\s*(?:for|is|:)?\s*([^.;\n]+)/giu,
    /\b(?:one|two|three|four|five|\d+)\s+months? of post[- ]launch support\b/giu,
    /\b(?:\d+\s+months? of support|no maintenance|no post[- ]launch support)\b/giu,
  ],
  ownership_handover: [
    /\b(?:handover|hand over|ownership|source code|repository|credentials|documentation)\s*(?:will include|includes|:|of)?\s*([^.;\n]+)/giu,
  ],
};

function uniqueEvidence(entries) {
  const seen = new Set();
  return entries.filter((entry) => {
    const key = `${entry.value.toLocaleLowerCase()}|${entry.quote}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function collectEvidence(requestText, patterns, valueGroup = 1) {
  const evidence = [];
  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    for (const match of requestText.matchAll(pattern)) {
      const rawValue = match[valueGroup] ?? match[0];
      const value = rawValue?.trim().replace(/[.,;]+$/, "");
      const quote = match[0]?.trim();
      if (!value || !quote) continue;
      // The quote is copied verbatim from the original request.
      evidence.push({ value, quote });
    }
  }
  return uniqueEvidence(evidence);
}

function collectSlotEvidence(requestText, slotId) {
  const patterns = RULES[slotId] ?? [];
  const evidence = [];

  for (const [patternIndex, pattern] of patterns.entries()) {
    if (slotId === "business_offers" && patternIndex <= 1) {
      for (const match of requestText.matchAll(pattern)) {
        const descriptor = patternIndex === 0 ? (match[1] ?? "").trim() : "";
        const type = (match[2] ?? "").trim();
        const value = `${descriptor}${type}`.trim();
        if (value) evidence.push({ value, quote: match[0].trim() });
      }
      pattern.lastIndex = 0;
      continue;
    }

    for (const entry of collectEvidence(requestText, [pattern])) {
      // Stop a goal at a contrast/reason clause; keep the complete original
      // quote so the extracted phrase remains directly auditable.
      if (slotId === "primary_goal") {
        const clauseBoundary = /,\s*(?:so|but|because|although)\b/i;
        entry.value = entry.value.split(clauseBoundary)[0].trim();
        entry.quote = entry.quote.split(clauseBoundary)[0].trim();
      }

      // A positive keyword match must not override an explicit exclusion.
      if (slotId === "online_selling_payments") {
        const start = Math.max(0, requestText.indexOf(entry.quote) - 45);
        const context = requestText.slice(start, requestText.indexOf(entry.quote));
        if (/\b(?:don't|dont|do not|no|without|not)\s+(?:want|need|require|any)?\s*$/i.test(context)) continue;
        if (/\b(?:don't|dont|do not)\s+(?:want|need)\b/i.test(entry.quote)) {
          entry.value = entry.quote;
        }
      }
      evidence.push(entry);
    }
  }

  return uniqueEvidence(evidence);
}

function buildItem(slotId, evidence) {
  if (evidence.length === 0) return null;

  const distinct = new Set(evidence.map((entry) => entry.value.toLocaleLowerCase()));
  const singleValueSlots = new Set([
    "business_name", "location_market", "number_of_pages", "deadline",
    "budget", "domain_name", "hosting",
    "main_contact", "revision_rounds",
  ]);

  // A deterministic rule can confirm a directly quoted fact. If a slot that
  // expects one value has competing candidates, retain evidence as Unclear.
  if (singleValueSlots.has(slotId) && distinct.size > 1) {
    // Preserve conflicting dates and budget statements as Unclear. For other
    // single-value slots, do not choose one candidate over another.
    if (!["deadline", "budget"].includes(slotId)) return null;
    return { slotId, status: "Unclear", value: null, evidence };
  }

  const values = [...new Map(evidence.map((entry) => [entry.value.toLocaleLowerCase(), entry.value])).values()];
  const joinedValues = values.join("; ");
  const isUndecidedBudget = slotId === "budget" && /\b(flexible|not decided|to be discussed|unlimited)\b/i.test(joinedValues);
  const isVagueDesign = slotId === "look_and_feel" && /\b(modern|simple|beautiful|nice|professional|attractive|creative|tasty)\b/i.test(joinedValues);
  const isMonthOnlyDeadline = slotId === "deadline" && /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/i.test(joinedValues);
  const status = isUndecidedBudget || isVagueDesign || isMonthOnlyDeadline ? "Unclear" : "Confirmed";

  return {
    slotId,
    status,
    value: status === "Confirmed" ? joinedValues : null,
    evidence,
  };
}

export function extractRuleBasedItems(requestText, slots) {
  if (typeof requestText !== "string") throw new TypeError("requestText must be a string");
  if (!Array.isArray(slots)) throw new TypeError("slots must be an array");

  const items = [];
  for (const slot of slots) {
    const evidence = collectSlotEvidence(requestText, slot.id);
    const item = buildItem(slot.id, evidence);
    if (item) items.push(item);
  }
  return items;
}
