
import { findVagueWords } from "./vagueWordMatcher.js";

import { findVagueWords } from "./vagueWordMatcher.js";

const DATE_PATTERN = /\b(?:today|tomorrow|tonight|next\s+(?:week|month)|by\s+(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2})|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2})\b/i;

const SLOT_PATTERNS = {
  number_of_pages: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+pages?\b/i,
  deadline: DATE_PATTERN,
  content_ready_date: DATE_PATTERN,
  revision_rounds: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds?|revisions?)\b/i,
  budget: /(?:[$₹£€]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rupees?|dollars?|euros?|pounds?)\b)/i,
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
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    normalize(quote).includes(normalize(value))
  );
}

function validateEvidence(slot, evidence, requestText) {
  if (
    !evidence ||
    typeof evidence !== "object" ||
    !quoteExists(requestText, evidence.quote)
  ) {
    return false;
  }

  if (evidence.value !== null && typeof evidence.value !== "string") {
    return false;
  }

  if (
    evidence.value !== null &&
    !valueInQuote(evidence.value, evidence.quote)
  ) {
    return false;
  }

  return true;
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
  const seen = new Set();

  for (const item of extractedItems) {
    if (
      !item ||
      typeof item.slotId !== "string" ||
      !allowed.has(item.slotId)
    ) {
      throw new Error(
        "Extraction contains an unknown or invalid slotId"
      );
    }

    if (seen.has(item.slotId)) {
      throw new Error(
        `Duplicate slotId returned by model: ${item.slotId}`
      );
    }

    seen.add(item.slotId);

    if (!Array.isArray(item.evidence) || item.evidence.length === 0) {
      throw new Error(
        `Slot ${item.slotId} must contain at least one evidence item`
      );
    }

    if (!["Confirmed", "Unclear"].includes(item.status)) {
      throw new Error(
        `Invalid status for slot ${item.slotId}`
      );
    }
  }

  return slots.map((slot) => {
    const item = extractedItems.find(
      (entry) => entry.slotId === slot.id
    );

    const base = {
      slotId: slot.id,
      category: slot.category,
      label: slot.label,
      question: slot.question,
      status: "Missing",
      value: null,
      evidence: [],
    };

    if (!item) {
      return base;
    }

    const evidence = item.evidence
      .filter((entry) =>
        validateEvidence(slot, entry, requestText)
      )
      .map((entry) => ({
        quote: entry.quote,
        value: entry.value,
      }));

    if (evidence.length === 0) {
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

    const vague = evidence.some(
      (entry) =>
        typeof entry.value === "string" &&
        findVagueWords(entry.value).length > 0
    );

    // Different values are not automatically contradictions.
    // The extraction status preserves the model's assessment
    // of whether the evidence is compatible or contradictory.
    const pattern = SLOT_PATTERNS[slot.id];

    const slotMismatch =
      pattern &&
      evidence.some((entry) => !pattern.test(entry.quote));

    const status =
      item.status === "Confirmed" &&
      !hasNullEvidence &&
      !vague &&
      !slotMismatch &&
      values.length > 0
        ? "Confirmed"
        : "Unclear";
    // Combine distinct compatible values belonging to this slot.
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
