
import { findVagueWords } from "./vagueWordMatcher.js";

const SENTENCE_CONTEXT_SLOTS = new Set(["colour_palette"]);
// These slots describe one value for the same project scope. Multiple
// different values therefore need clarification rather than being combined.
const SINGLE_VALUE_SLOTS = new Set([
  "number_of_pages",
  "budget",
  "deadline",
  "content_ready_date",
  "revision_rounds",
]);
const STRICT_PATTERN_SLOTS = new Set(["colour_palette"]);
const NEGATION_BEFORE_VALUE = /\b(?:do not|don't|does not|doesn't|did not|didn't|cannot|can't|will not|won't|must not|mustn't|should not|shouldn't|would not|wouldn't|need not|needn't|not|without|exclude(?:d|s|ing)?|avoid(?:ed|s|ing)?|no need(?: to)?|no)\b/iu;
const NEGATION_AFTER_VALUE = /\b(?:is|are|was|were)\s+not\b|\b(?:isn't|aren't|wasn't|weren't)\s+(?:required|needed|necessary|included|wanted)\b|\bnot\s+(?:required|needed|necessary|included|wanted)\b/iu;

export const SLOT_EVIDENCE_PATTERNS = {
  business_name: /\b(?:my|our|the)\s+(?:business|company|brand|shop|store|restaurant|agency|studio|bakery|showroom|clinic|salon|firm)\s+(?:name\s+is|is|called|named)\b|\b(?:business|company|brand)\s+name\s+(?:is|:)|\b(?:called|named|known as)\b/i,
  business_offers: /\b(?:(?:my|our|the)\s+)?(?:business|company|brand|bakery|shop|store|restaurant|agency|studio|clinic|salon|firm)\s+(?:offer(?:s|ing)?|sell(?:s|ing)?)\s+(?:\w+\s+){0,3}\w+\b|\b(?:we|I)\s+(?:offer|sell)\s+(?:\w+\s+){0,3}\w+\b|\bprovid(?:e|es|ing)\s+(?:\w+\s+){0,3}(?:products?|services?)\b|\bspeciali[sz]e[sd]?\b|\b(?:a|an)\s+(?:[\w-]+\s+){0,3}(?:business|cafe|caf\u00e9|restaurant|shop|store|agency|studio|bakery|clinic|salon|gym)\b/i,
  target_audience: /\b(?:target (?:audience|customers?|users?)|audience (?:is|includes|consists of)|aimed at|intended for|designed for|for children|for adults|for students|for businesses|serves? [\w ]+ people)\b/i,
  location_market: /\b(?:located in|based in|location|market|serve|serves|serving|operate in|operates in|operating in|customers in|across [A-Z][\w-]*)\b|\bin\s+(?!(?:English|Kannada|Hindi|Spanish|French)\b)[A-Z][\p{L}-]+/u,
  competitors_inspiration: /\b(?:competitors?|inspiration|inspired by|take inspiration|similar to|alternative to|rival|benchmark|I like the websites? of)\b/i,
  primary_goal: /\b(?:primary goal|main goal|main objective|primary objective|goal of (?:the )?(?:website|site)|objective of (?:the )?(?:website|site)|increase sales|generate leads|build awareness|drive bookings)\b/i,
  secondary_goals: /\b(?:secondary goal|additional goal|also want|another goal|other objective|secondary objective)\b/i,
  success_measurement: /\b(?:measure success|success metric|key performance indicator|\bKPI\b|conversion rate|number of leads|visitor numbers|track success|measure performance)\b/i,
  main_call_to_action: /\b(?:call to action|CTA|click|book(?:\s+(?:now|a|an|your))?|subscribe|sign up|register|contact us|request a quote|make an enquiry|place an order)\b/i,
  number_of_pages: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+pages?\b/i,
  page_list: /\b(?:pages?\s*(?::|are|must|should|will|include)|sitemap|home(?:page)?|about(?: us)? page|contact page|services page|menu page|gallery page|landing page|product page|pricing page)\b/i,
  key_features: /\b(?:feature|features|functionality|functionalities|capability|capabilities|search function|filtering|booking system|user accounts?|dashboard|chatbot|gallery|catalogue|catalog|browse products by category|search for products|add (?:items|products) to (?:their |the )?cart|place orders|view class schedules|book (?:fitness )?sessions online|manage inventory|update prices|view orders)\b/i,  contact_form: /\b(?:contact form|enquiry form|inquiry form|contact us form|message form)\b/i,
  online_selling_payments: /\b(?:online sell|e-commerce|ecommerce|online store|checkout|payment|payments|pay online|shopping cart|cart|online order|accept orders|place orders|sell online)\b/i,
  content_management: /\b(?:content management|CMS|admin(?:istrator)? area|admin panel|admin access|manage content|edit content|update content|content editor|\badmin\b.{0,60}\b(?:add|update|manage|view|edit|delete)\b)\b/i,
  integrations: /\b(?:integrat(?:e|ion|ions)|connect to|connect with|social media|instagram|google maps|maps integration|email integration|mailchimp|whatsapp integration|third-party service)\b/i,
  multiple_languages: /\b(?:multiple languages|more than one language|multi-lingual|multilingual|bilingual|language support|languages?\s+(?:English|Spanish|French|Hindi|Kannada)|in\s+(?:English|Kannada)(?:\s+and\s+(?:English|Kannada))?)\b/i,
  look_and_feel: /\b(?:look and feel|visual style|design style|aesthetic|modern|minimalist|minimal|traditional|playful|professional|luxurious|bold design|clean design)\b/i,
  colour_palette: /\b(?:colou?rs?|palette|colour scheme|color scheme|brand colours|brand colors|hex codes?)\b|\b(?:prefer(?:s|red)?|want(?:s|ed)?|use|choose|selected?)\s+(?:black|white|red|blue|green|yellow|orange|purple|pink|brown|grey|gray|beige|navy|teal|maroon)\b/i,
  logo_brand_assets: /\b(?:logo|brand assets?|brand guidelines?|brand guide|brand kit|style guide|visual identity)\b/i,
  fonts: /\b(?:fonts?|typefaces?|typography|font family|font style|for headings|for body text)\b/i,
  reference_websites: /\b(?:reference websites?|example websites?|websites? (?:I|we) like|I like the websites? of|inspiration websites?|website references?|URL|urls)\b/i,
  mobile_tablet_support: /\b(?:mobile|tablet|responsive|phone|smartphone|mobile-friendly|mobile support|tablet support)\b/i,
  text_supplier: /\b(?:write the (?:website )?text|provide the (?:website )?text|provide all website text|supply the (?:website )?text|text content|website copy|copy will be written|content writer|(?:client|developer|we|I|they) will write(?: all)? (?:website )?(?:text|content|copy)|client will write)\b/i,
  images_video_supplier: /\b(?:images?|photographs?|photos?|videos?|visual assets?|provide.*(?:images?|photos?|videos?)|supply.*(?:images?|photos?|videos?))\b/i,
  copywriting: /\b(?:copywriting|copywriter|write the copy|writing website content|content writing service)\b/i,
  content_ready_date: /\b(?:content|text|copy|images?|photos?|videos?).{0,45}(?:ready|available|delivered|provided|supplied)\b|\b(?:ready|available|delivered|provided|supplied).{0,45}(?:content|text|copy|images?|photos?|videos?)\b/i,
  legal_pages: /\b(?:privacy policy|privacy page|terms(?: and conditions| of service| of use)?|legal pages?|cookie policy|disclaimer)\b/i,
  platform_tech_stack: /\b(?:platform|tech stack|technology stack|WordPress|Shopify|Wix|Webflow|React|Next\.js|Laravel|Django|Node\.?js|Express|MongoDB|PostgreSQL|MySQL|Firebase|Supabase|framework|CMS platform)\b/i,
  domain_name: /\b(?:domain|domain name|website address|URL to register|domain registration)\b/i,
  hosting: /\b(?:hosting|hosted|web host|hosting provider|server hosting|deploy(?:ment)?)\b/i,
  seo: /\b(?:SEO|search engine optimisation|search engine optimization|search rankings|keyword optimisation|keyword optimization)\b/i,
  analytics: /\b(?:analytics|Google Analytics|visitor tracking|traffic tracking|track visitors|tracking pixel|Matomo)\b/i,
  accessibility_browser_support: /\b(?:accessibility|WCAG|screen reader|keyboard navigation|browser support|browsers?|Chrome|Firefox|Safari|Edge|compatibility)\b/i,
  security_performance: /\b(?:security|secure|HTTPS|SSL|performance|page speed|loading speed|load time|uptime|caching|encryption)\b/i,
  budget: /(?:[$₹£€]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rupees?|dollars?|euros?|pounds?)\b)/i,
  deadline: /\b(?:deadline|due date|launch date|go[ -]?live date|completion date|delivery date|website launch|site launch|launch by|website must launch|deliver by|delivery (?:is )?required by|complete by|must go live)\b.{0,60}\b(?:today|tomorrow|tonight|next\s+(?:week|month)|by\s+)?(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4})\b|\b(?:today|tomorrow|tonight|next\s+(?:week|month)|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4})\b.{0,60}\b(?:deadline|due date|launch|go[ -]?live|completion|delivery)\b/i,
  milestones: /\b(?:milestone|milestones|phase|phases|stage|stages|interim delivery|first draft|design approval|beta release)\b/i,
  payment_terms: /\b(?:payment terms?|payment schedule|payment will be|deposit|instalment|installment|upfront|on completion|upon delivery|after design approval|after final delivery|advance payment|percentage of (?:the )?(?:total|fee|cost)|\d+\s*%\s*(?:upfront|after|on|upon))\b/i,
  rush_priority: /\b(?:ASAP|urgent|urgency|rush|priority|high-priority|expedited|time-sensitive|before the event|launch event|hard deadline)\b/i,
  main_contact: /\b(?:main point of contact|primary contact|project contact|contact person|decision maker|decision-maker|liaison|will be the contact)\b/i,
  communication_channel: /\b(?:communicat(?:e|ion)|updates? via|contact via|WhatsApp|Slack|email|phone calls?|video calls?|weekly meetings?|daily updates?)\b/i,
  revision_rounds: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds?|revisions?)\b/i,
  approval_process: /\b(?:approval|approve|sign-off|signoff|review process|review and approve|client review|who will review|approval workflow)\b/i,
  definition_of_done: /\b(?:definition of done|consider(?:ed)? complete|project complete|project is complete|completion criteria|acceptance criteria|done when|finished when|final deliverable accepted)\b/i,  post_launch_support: /\b(?:post-launch|after launch|maintenance|ongoing support|support period|warranty|bug fixes after|technical support)\b/i,
  ownership_handover: /\b(?:ownership|handover|hand over|transfer ownership|source files|source code|credentials|login details|documentation|admin access transfer|intellectual property)\b/i,
};

function normalize(value) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function quoteExists(requestText, quote) {
  return (
    typeof quote === "string" &&
    quote.trim().length > 0 &&
    requestText.includes(quote)
  );
}

function valueInQuote(value, quote) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return false;
  }

  const normalizedValue = normalize(value);
  const normalizedQuote = normalize(quote);

  if (!normalizedValue) {
    return false;
  }

  return ` ${normalizedQuote} `.includes(` ${normalizedValue} `);
}

const STANDALONE_BRAND_NAME = /^(?:[A-Z][a-z]+[A-Z][A-Za-z0-9]*|[A-Z]{2,})(?:\s+[A-Z][A-Za-z0-9]*)*$/u;

function patternMatchesSlot(slotId, quote, requestText) {
  const pattern = SLOT_EVIDENCE_PATTERNS[slotId];
  if (!pattern) return false;
  if (pattern.test(quote)) return true;

  if (SENTENCE_CONTEXT_SLOTS.has(slotId)) {
    return sentencesForQuote(requestText, quote).some((sentence) =>
      pattern.test(sentence)
    );
  }

  return false;
}

function matchesSlotEvidence(slot, entry, requestText) {
  const contextualMatch = patternMatchesSlot(slot.id, entry.quote, requestText);

  if (slot.id === "business_name") {
    const quoteStart = requestText.indexOf(entry.quote);
    const quoteEnd = quoteStart + entry.quote.length;
    const before = requestText.slice(Math.max(0, quoteStart - 60), quoteStart);
    const after = requestText.slice(quoteEnd, quoteEnd + 80);
    const hasBusinessContext =
      /\b(?:for|business|company|brand)\s*(?::|is|named|called)?\s*$/iu.test(before) ||
      /^\s*,?\s*(?:is\s+)?(?:a|an)\b/iu.test(after);
    const standaloneBrandMatch =
      typeof entry.value === "string" &&
      entry.quote.trim() === entry.value.trim() &&
      STANDALONE_BRAND_NAME.test(entry.value.trim()) &&
      hasBusinessContext;
    const name = typeof entry.value === "string" ? entry.value.trim() : "";
    const introducedInQuote =
      STANDALONE_BRAND_NAME.test(name) &&
      (entry.quote.includes(`for ${name}, a `) || entry.quote.includes(`for ${name}, an `));

    if (contextualMatch || standaloneBrandMatch || introducedInQuote) return true;

    // A standalone proper noun is not enough to establish a business name.
    // Require business context for names that do not match an explicit naming phrase.
    return false;
  } else if (contextualMatch) {
    return true;
  }

  // Slot patterns are useful for catching an obvious cross-slot assignment,
  // but they are not a whitelist of acceptable natural-language phrasing.
  // If no competing slot recognises the quote, let the AI's semantic mapping
  // stand and rely on the strict quote/value provenance checks below.
  const clearlyBelongsToAnotherSlot = Object.keys(SLOT_EVIDENCE_PATTERNS).some(
    (otherSlotId) =>
      otherSlotId !== slot.id &&
      patternMatchesSlot(otherSlotId, entry.quote, requestText)
  );

  return !STRICT_PATTERN_SLOTS.has(slot.id) && !clearlyBelongsToAnotherSlot;
}

function isNegatedEvidence(entry) {
  if (typeof entry.value !== "string" || !entry.value.trim()) return false;

  const quote = entry.quote.toLowerCase();
  const value = entry.value.trim().toLowerCase();
  const valueStart = quote.indexOf(value);
  if (valueStart === -1) return false;

  // Restrict the check to the clause containing this value. A negative
  // statement about copywriting must not negate a separate payment requirement.
  const prefix = quote
    .slice(0, valueStart)
    .split(/[,;.!?]|\bbut\b|\bhowever\b/iu)
    .at(-1);
  const suffix = quote
    .slice(valueStart + value.length)
    .split(/[,;.!?]|\bbut\b|\bhowever\b/iu)[0];

  if (/\bnot\s+(?:only|just)\b/iu.test(prefix)) return false;
  if (/\bno\s+(?:later|earlier)\b/iu.test(prefix)) return false;

  return NEGATION_BEFORE_VALUE.test(prefix) || NEGATION_AFTER_VALUE.test(suffix);
}

function validEvidenceShape(evidence, requestText) {
  return (
    evidence &&
    typeof evidence === "object" &&
    quoteExists(requestText, evidence.quote) &&
    (evidence.value === null || typeof evidence.value === "string")
  );
}

// Split coordinated requirements when a conjunction introduces a new action.
// This prevents wording such as "modern website and include a gallery" from
// making the independent gallery requirement inherit the design qualifier.
function splitRequirementClauses(sentence) {
  return sentence
    .split(
      /\s+(?:and|but|then)\s+(?=(?:add|allow|build|create|display|enable|feature|have|include|integrate|make|offer|provide|show|support|use|accept|sell|implement|ensure)\b)/iu
    )
    .map((clause) => clause.trim())
    .filter(Boolean);
}
function sentencesForQuote(requestText, quote) {
  const sentences = requestText.split(
    /(?<=[.!?;])\s+|(?<=[\p{L}\p{N})\]"'”’]{2}[.!?;])(?=\p{Lu}(?:\p{Ll}|\s|['’]))|\r?\n+/u
  );
  const matching = [];
  let searchFrom = 0;

  while (searchFrom < requestText.length) {
    const quoteStart = requestText.indexOf(quote, searchFrom);
    if (quoteStart === -1) break;

    let offset = 0;
    for (const sentence of sentences) {
      const sentenceStart = requestText.indexOf(sentence, offset);
      if (sentenceStart === -1) continue;
      const sentenceEnd = sentenceStart + sentence.length;

      if (quoteStart < sentenceEnd && quoteStart + quote.length > sentenceStart) {
        matching.push(sentence);
      }

      offset = sentenceEnd;
      while (offset < requestText.length && /[.!?;\r\n\s]/u.test(requestText[offset])) {
        offset += 1;
      }
    }

    searchFrom = quoteStart + Math.max(quote.length, 1);
  }

  return [...new Set(matching)];
}

// Return only the requirement clause(s) containing this exact quote. A vague
// phrase in a separate coordinated requirement must not contaminate this one.
function sourceClausesForQuote(requestText, quote) {
  // The second alternative handles a missing space ("Manipal.Make it"). It needs
  // two characters before the punctuation and a normal capitalised word after it,
  // so names such as "ASP.NET" and "U.S.A" stay whole.
  const sentences = requestText.split(
    /(?<=[.!?;])\s+|(?<=[\p{L}\p{N})\]"'”’]{2}[.!?;])(?=\p{Lu}(?:\p{Ll}|\s|['’]))|\r?\n+/u
  );
  const matching = [];
  let searchFrom = 0;

  while (searchFrom < requestText.length) {
    const quoteStart = requestText.indexOf(quote, searchFrom);
    if (quoteStart === -1) break;

    let offset = 0;
    for (const sentence of sentences) {
      const sentenceStart = requestText.indexOf(sentence, offset);
      if (sentenceStart === -1) continue;
      const sentenceEnd = sentenceStart + sentence.length;

      if (quoteStart < sentenceEnd && quoteStart + quote.length > sentenceStart) {
        const localClauses = splitRequirementClauses(sentence);
        let clauseOffset = sentenceStart;

        for (const clause of localClauses) {
          const clauseStart = requestText.indexOf(clause, clauseOffset);
          if (clauseStart === -1) continue;
          const clauseEnd = clauseStart + clause.length;

          if (quoteStart < clauseEnd && quoteStart + quote.length > clauseStart) {
            matching.push(clause);
          }
          clauseOffset = clauseEnd;
        }
      }

      offset = sentenceEnd;
      while (offset < requestText.length && /[.!?;\r\n\s]/u.test(requestText[offset])) {
        offset += 1;
      }
    }

    searchFrom = quoteStart + Math.max(quote.length, 1);
  }

  return [...new Set(matching)];
}

export function checkSlots({
  requestText,
  extractedItems,
  slots,
}) {
  if (typeof requestText !== "string") {
    throw new TypeError("requestText must be a string");
  }

  if (!Array.isArray(extractedItems) || !Array.isArray(slots)) {
    throw new TypeError(
      "extractedItems and slots must be arrays"
    );
  }

  const allowed = new Set(slots.map((slot) => slot.id));
  const extractedBySlot = new Map();

  // Treat each model item as an untrusted candidate, not as a reason to abort
  // the whole analysis. Ignore unknown slots and merge duplicate slot records;
  // valid evidence for one slot must survive an unrelated malformed item.
  for (const item of extractedItems) {
    if (!item || typeof item.slotId !== "string" || !allowed.has(item.slotId)) {
      continue;
    }

    const incomingEvidence = Array.isArray(item.evidence) ? item.evidence : [];
    const existing = extractedBySlot.get(item.slotId);

    if (existing) {
      existing.evidence.push(...incomingEvidence);
    } else {
      extractedBySlot.set(item.slotId, { evidence: [...incomingEvidence] });
    }
  }

  return slots.map((slot) => {
    const item = extractedBySlot.get(slot.id);

    const base = {
      slotId: slot.id,
      category: slot.category,
      label: slot.label,
      question: slot.question,
      priority: slot.priority,
      status: "Missing",
      value: null,
      evidence: [],
    };

    if (!item) {
      return base;
    }

    // Do not silently forgive a partially fabricated extraction. Keep valid
    // evidence for review, but downgrade the entire slot if any supplied item
    // is malformed or quotes text that does not exist in the request.
    const hasInvalidEvidence = item.evidence.some(
      (entry) => !validEvidenceShape(entry, requestText)
    );

    const seenEvidence = new Set();
    const evidence = item.evidence
      .filter((entry) => validEvidenceShape(entry, requestText))
      .filter((entry) => {
        const key = `${entry.value ?? ""}\u0000${entry.quote}`;
        if (seenEvidence.has(key)) return false;
        seenEvidence.add(key);
        return true;
      })
      .map((entry) => ({
        quote: entry.quote,
        // Never trust a value that cannot be verified inside its quote.
        value:
          entry.value !== null && valueInQuote(entry.value, entry.quote)
            ? entry.value
            : null,
      }));

    if (evidence.length === 0) {
      // With no verbatim source evidence, the request has not established that
      // this topic was mentioned. Keep the slot Missing rather than creating
      // an unsupported Unclear item from a malformed model response.
      return base;
    }

    const values = [
      ...new Map(
        evidence
          .filter((entry) => typeof entry.value === "string")
          .map((entry) => [normalize(entry.value), entry.value])
      ).values(),
    ];

    const hasNullEvidence = evidence.some(
      (entry) => entry.value === null
    );

    // Distinct values in a single-value slot conflict; preserve both quotes
    // for review instead of silently choosing one.
    const hasContradictoryValues =
      SINGLE_VALUE_SLOTS.has(slot.id) && values.length > 1;

    // Keep clause boundaries for detecting evidence that spans independent
    // requirements. Vague wording itself is checked against the extracted value.
    const sourceClausesByEvidence = evidence.map((entry) =>
      sourceClausesForQuote(requestText, entry.quote)
    );

    const hasCrossClauseEvidence = sourceClausesByEvidence.some(
      (sourceClauses) => sourceClauses.length > 1
    );

    const hasNegatedEvidence = evidence.some(isNegatedEvidence);

    const vague = evidence.some((entry) => {
      // Judge vagueness on the extracted requirement, not every word in its
      // surrounding sentence. Otherwise "modern" can incorrectly downgrade
      // an unrelated, concrete value such as "LOCOPOCO" or "5".
      const valueIsVague =
        typeof entry.value === "string" &&
        findVagueWords(entry.value).length > 0;

      // A style quote may contain the vague wording while the model extracts
      // only a nearby noun (for example, "design" from "modern design").
      const vagueStyleEvidence =
        slot.id === "look_and_feel" && findVagueWords(entry.quote).length > 0;

      return valueIsVague || vagueStyleEvidence;
    });

    // Slot patterns catch obvious cross-slot assignments without acting as a
    // whitelist for every valid way a client might phrase a requirement.
    const slotMismatch = evidence.some((entry) =>
      !matchesSlotEvidence(slot, entry, requestText)
    );

    const status =
      !hasInvalidEvidence &&
      !hasNullEvidence &&
      !hasContradictoryValues &&
      !hasNegatedEvidence &&
      !vague &&
      !hasCrossClauseEvidence &&
      !slotMismatch &&
      values.length > 0
        ? "Confirmed"
        : "Unclear";

    const value =
      status === "Confirmed" ? values.join("; ") : null;

    return {
      ...base,
      status,
      value,
      evidence,
    };
  });
}
