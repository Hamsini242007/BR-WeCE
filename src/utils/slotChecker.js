/**
 * Evidence-first validation for BriefReady.
 *
 * The model is responsible for interpreting natural language and assigning
 * requirements to decision slots. This module deliberately does not try to
 * repeat that semantic work with slot-specific regular expressions.
 *
 * Deterministic responsibilities here are limited to:
 *   1. accepting only known slot IDs and supported statuses;
 *   2. verifying that each quote is an exact substring of the request;
 *   3. verifying that each extracted value is present in its own quote;
 *   4. refusing to confirm a slot without at least one supported value; and
 *   5. retaining uncertainty when the model reports ambiguity or conflict.
 *
 * A quote may support multiple slots. Evidence is never required to be
 * exclusive to one slot, and unrelated wording elsewhere in the quote cannot
 * downgrade an independently extracted value.
 */

import { classifyEvidence } from "./negationGuard.js";

function normalizeForContainment(value) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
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

function valueExistsInQuote(value, quote) {
  if (typeof value !== "string" || !value.trim()) return false;

  const normalizedValue = normalizeForContainment(value);
  const normalizedQuote = normalizeForContainment(quote);

  if (!normalizedValue) return false;

  // Token boundaries prevent a value such as "5" from being accepted from
  // "50", while allowing punctuation variants such as "5-page".
  return ` ${normalizedQuote} `.includes(` ${normalizedValue} `);
}

function isValidEvidenceShape(entry, requestText) {
  return Boolean(
    entry &&
      typeof entry === "object" &&
      quoteExists(requestText, entry.quote) &&
      (entry.value === null || typeof entry.value === "string")
  );
}

function groupModelItems(extractedItems, allowedSlotIds) {
  const grouped = new Map();

  for (const item of extractedItems) {
    // Ignore malformed or unknown records rather than failing the entire
    // analysis. The corresponding decision slot will remain Missing.
    if (
      !item ||
      typeof item.slotId !== "string" ||
      !allowedSlotIds.has(item.slotId) ||
      !["Confirmed", "Unclear"].includes(item.status)
    ) {
      continue;
    }

    const existing = grouped.get(item.slotId);
    const evidence = Array.isArray(item.evidence) ? item.evidence : [];

    if (!existing) {
      grouped.set(item.slotId, {
        status: item.status,
        evidence: [...evidence],
      });
      continue;
    }

    // Duplicate model records are merged conservatively. One Unclear record
    // keeps the combined slot Unclear; valid evidence from either is retained.
    existing.status =
      existing.status === "Unclear" || item.status === "Unclear"
        ? "Unclear"
        : "Confirmed";
    existing.evidence.push(...evidence);
  }

  return grouped;
}

export function checkSlots({ requestText, extractedItems, slots }) {
  if (typeof requestText !== "string") {
    throw new TypeError("requestText must be a string");
  }

  if (!Array.isArray(extractedItems) || !Array.isArray(slots)) {
    throw new TypeError("extractedItems and slots must be arrays");
  }

  const allowedSlotIds = new Set(slots.map((slot) => slot.id));
  const itemsBySlot = groupModelItems(extractedItems, allowedSlotIds);

  return slots.map((slot) => {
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

    const item = itemsBySlot.get(slot.id);
    if (!item) return base;

    // Validate each evidence item independently. A fabricated or malformed
    // quote must not erase a separate, independently verifiable quote.
    const evidence = item.evidence
      .filter((entry) => isValidEvidenceShape(entry, requestText))
      .map((entry) => {
        const value =
          typeof entry.value === "string" &&
          valueExistsInQuote(entry.value, entry.quote)
            ? entry.value.trim()
            : null;

        return {
          quote: entry.quote,
          value,
        };
      });

    const rawSupported = evidence.filter(
      (entry) => typeof entry.value === "string" && entry.value.length > 0
    );

    // Negation guard: judge each supported value against the ORIGINAL request.
    // A negated value is never a requirement; ambiguous ones are never Confirmed.
    const judged = rawSupported.map((entry) => ({
      entry,
      ...classifyEvidence(requestText, entry),
    }));
    const widen = (j) =>
      j.state === "affirmed" || !j.sentence
        ? j.entry
        : { ...j.entry, quote: j.sentence, negation: j.state };
    const affirmedEvidence = judged.filter((j) => j.state === "affirmed").map((j) => j.entry);
    const negatedJudged = judged.filter((j) => j.state === "negated");
    const clashes = negatedJudged.some((n) =>
      affirmedEvidence.some(
        (a) =>
          valueExistsInQuote(n.entry.value, a.value) ||
          valueExistsInQuote(a.value, n.entry.value)
      )
    );
    const supportedEvidence = affirmedEvidence;
    let negationFlag = null;
    if (clashes || judged.some((j) => j.state === "mixed")) negationFlag = "contradictory";
    else if (judged.some((j) => j.state === "double_negative")) negationFlag = "double_negative";
    else if (negatedJudged.length > 0) negationFlag = "negated";

    if (negationFlag && (supportedEvidence.length === 0 || negationFlag !== "negated")) {
      // Nothing safely affirmed, or the meaning is ambiguous/contradictory:
      // keep the client's own sentence as evidence and ask, never confirm.
      return {
        ...base,
        status: "Unclear",
        negation: negationFlag,
        evidence: judged.map(widen),
      };
    }

    if (supportedEvidence.length === 0) {
      return {
        ...base,
        status: evidence.length > 0 ? "Unclear" : "Missing",
        evidence,
      };
    }

    const uniqueValues = [
      ...new Map(
        supportedEvidence.map((entry) => [
          normalizeForContainment(entry.value),
          entry.value,
        ])
      ).values(),
    ];

    // A deadline is a single-value decision. Conflicting explicit dates must
    // remain unresolved; other slots can legitimately contain collections.
    const hasConflictingDeadlines =
      slot.id === "deadline" && uniqueValues.length > 1;

    const isConfirmed =
      item.status === "Confirmed" &&
      !hasConflictingDeadlines &&
      uniqueValues.length > 0;

    return {
      ...base,
      status: isConfirmed ? "Confirmed" : "Unclear",
      value: isConfirmed ? uniqueValues.join("; ") : null,
      // Only show evidence values that passed exact quote/value verification.
      // Null-valued evidence is retained only when no supported value exists.
      evidence: isConfirmed ? supportedEvidence : evidence,
      ...(negatedJudged.length > 0
        ? { exclusions: negatedJudged.map((j) => ({ value: j.entry.value, quote: j.sentence })) }
        : {}),
    };
  });
}

export { valueExistsInQuote };
