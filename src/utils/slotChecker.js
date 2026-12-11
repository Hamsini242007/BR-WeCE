import { findVagueWords } from "./vagueWordMatcher.js";
const DATE_OR_TIME_PATTERN =
  /\b(?:today|tomorrow|tonight|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+(?:week|month)|end\s+of\s+(?:the\s+)?month|in\s+\d+\s+(?:days?|weeks?|months?)|by\s+(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}\b)/i;

const PAGE_COUNT_PATTERN =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+pages?\b/i;

const REVISION_COUNT_PATTERN =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds?|revisions?)\b/i;

const BUDGET_AMOUNT_PATTERN =
  /(?:[$₹£€]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rupees?|dollars?|euros?|pounds?)\b)/i;

const SLOT_EVIDENCE_PATTERNS = {
  number_of_pages: PAGE_COUNT_PATTERN,
  deadline: DATE_OR_TIME_PATTERN,
  content_ready_date: DATE_OR_TIME_PATTERN,
  revision_rounds: REVISION_COUNT_PATTERN,
  budget: BUDGET_AMOUNT_PATTERN,
};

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
  if (typeof value !== "string" || value.trim().length === 0) {
    return false;
  }

  return normalizeText(quote).includes(normalizeText(value));
}

function supportsSlot(slotId, quote) {
  const pattern = SLOT_EVIDENCE_PATTERNS[slotId];

  // Slots without a specialised format still require the extracted
  // value to appear in the supporting quote.
  if (!pattern) {
    return true;
  }

  return pattern.test(quote);
}

function getUniqueValues(items) {
  return [
    ...new Set(
      items.map((item) => normalizeText(item.value))
    ),
  ];
}

export function checkSlots({ requestText, extractedItems, slots }) {
  if (typeof requestText !== "string") {
    throw new TypeError("requestText must be a string");
  }

  if (!Array.isArray(extractedItems) || !Array.isArray(slots)) {
    throw new TypeError("extractedItems and slots must be arrays");
  }

  return slots.map((slot) => {
    const matchingItems = extractedItems.filter(
      (item) => item?.slotId === slot.id
    );

    const quotedItems = matchingItems.filter((item) =>
      quoteExists(requestText, item.quote)
    );

    const confirmedItems = quotedItems.filter(
      (item) =>
        item.status === "Confirmed" &&
        valueAppearsInQuote(item.value, item.quote) &&
        supportsSlot(slot.id, item.quote) &&
        findVagueWords(item.value).length === 0
    );

    const unclearItems = quotedItems.filter(
      (item) => item.status === "Unclear"
    );

    // A genuine quote assigned to a slot but failing its evidence
    // checks must not silently become Confirmed.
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
