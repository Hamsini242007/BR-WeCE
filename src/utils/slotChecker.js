
import { findVagueWords } from "./vagueWordMatcher.js";

const DATE_OR_TIME_PATTERN =
  /\b(?:today|tomorrow|tonight|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+(?:week|month)|end\s+of\s+(?:the\s+)?month|in\s+\d+\s+(?:days?|weeks?|months?)|by\s+(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}\b)/i;

const PAGE_COUNT_PATTERN =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+pages?\b/i;

const REVISION_COUNT_PATTERN =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds?|revisions?)\b/i;

const BUDGET_AMOUNT_PATTERN =
  /(?:[$₹£€]\s?\d[\d,]*(?:\.\d+)?|â‚¹\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rupees?|dollars?|euros?|pounds?)\b)/i;

const SLOT_EVIDENCE_PATTERNS = {
  number_of_pages: PAGE_COUNT_PATTERN,
  deadline: DATE_OR_TIME_PATTERN,
  content_ready_date: DATE_OR_TIME_PATTERN,
  revision_rounds: REVISION_COUNT_PATTERN,
  budget: BUDGET_AMOUNT_PATTERN,
};

// Additional evidence terms for slots whose wording may differ
// from the actual language used in a client request.
const SLOT_ALIASES = {
  number_of_pages: ["pages", "page count"],
  deadline: ["deadline", "launch", "due date", "completion date"],
  content_ready_date: [
    "content ready",
    "text ready",
    "content",
    "photographs ready",
  ],
  revision_rounds: ["revision", "revisions", "rounds"],
  budget: ["budget", "cost", "price", "spend"],
};

const IGNORED_ANCHORS = new Set([
  "what",
  "which",
  "who",
  "how",
  "when",
  "where",
  "why",
  "are",
  "is",
  "the",
  "a",
  "an",
  "and",
  "or",
  "for",
  "to",
  "of",
  "in",
  "on",
  "do",
  "does",
  "should",
  "would",
  "will",
  "must",
  "can",
  "your",
  "you",
  "we",
  "i",
  "my",
  "our",
  "it",
  "be",
  "have",
  "has",
  "include",
  "required",
  "expected",
  "specific",
  "website",
  "project",
]);

function normalizeText(value) {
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

function valueAppearsInQuote(value, quote) {
  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    return false;
  }

  return normalizeText(quote).includes(normalizeText(value));
}

function getSlotAnchors(slot) {
  const words = [
    slot.id,
    slot.label,
    slot.question,
  ]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(
      (word) => word.length > 1 && !IGNORED_ANCHORS.has(word)
    );

  const aliases = SLOT_ALIASES[slot.id] ?? [];

  return [
    ...new Set([
      ...words,
      ...aliases.map((alias) => alias.toLowerCase()),
    ]),
  ];
}

function supportsSlot(slot, quote, validateFormat = true) {
  if (typeof quote !== "string" || !quote.trim()) {
    return false;
  }

  const normalizedQuote = normalizeText(quote);
  const anchors = getSlotAnchors(slot);

  const hasMatchingAnchor = anchors.some((anchor) => {
    const escaped = anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return new RegExp(`\\b${escaped}\\b`, "i").test(
      normalizedQuote
    );
  });

  if (!hasMatchingAnchor) {
    return false;
  }

  // Strict format checks are only required for Confirmed values.
  if (validateFormat) {
    const pattern = SLOT_EVIDENCE_PATTERNS[slot.id];

    if (pattern && !pattern.test(quote)) {
      return false;
    }
  }

  return true;
}

function getUniqueValues(items) {
  return [
    ...new Set(
      items.map((item) => normalizeText(item.value))
    ),
  ];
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

  return slots.map((slot) => {
    const matchingItems = extractedItems.filter(
      (item) => item?.slotId === slot.id
    );

    // First verify that every quote actually exists in the request.
    const quotedItems = matchingItems.filter((item) =>
      quoteExists(requestText, item.quote)
    );

    // Then verify slot relevance, extracted value and specificity.
    const confirmedItems = quotedItems.filter(
      (item) =>
        item.status === "Confirmed" &&
        supportsSlot(slot, item.quote) &&
        valueAppearsInQuote(item.value, item.quote) &&
        findVagueWords(item.value).length === 0
    );

    const unclearItems = quotedItems.filter(
      (item) =>
        item.status === "Unclear" &&
        supportsSlot(slot, item.quote, false)
    );

    // A genuine quote that fails confirmation checks is not
    // silently accepted as Confirmed.
    const rejectedConfirmedItems = quotedItems.filter(
      (item) =>
        item.status === "Confirmed" &&
        !confirmedItems.includes(item)
    );

    const uniqueValues = getUniqueValues(confirmedItems);
    const hasConflict = uniqueValues.length > 1;

    let status = "Missing";
    let value = null;
    let evidence = [];

    if (
      hasConflict ||
      unclearItems.length > 0 ||
      rejectedConfirmedItems.length > 0
    ) {
      status = "Unclear";

      evidence = [
        ...confirmedItems,
        ...unclearItems,
        ...rejectedConfirmedItems,
      ].map((item) => ({
        quote: item.quote,
        value: item.value ?? null,
      }));
    } else if (confirmedItems.length > 0) {
      status = "Confirmed";
      value = confirmedItems[0].value;

      evidence = confirmedItems.map((item) => ({
        quote: item.quote,
        value: item.value,
      }));
    }

    return {
      slotId: slot.id,
      category: slot.category,
      label: slot.label,
      question: slot.question,
      status,
      value,
      evidence,
    };
  });
}
