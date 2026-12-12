
const BUSINESS_NAME_PATTERNS = [
  /\b(?:my|our|the)\s+(?:business|company|brand|shop|store|restaurant|agency|studio|bakery|clinic|salon|firm)\s+(?:name\s+is|is|called|named)\s+([A-Z][\p{L}\p{N}.'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'-]*){0,4})/gu,
  /\b(?:business|company|brand)\s+name\s*:\s*([A-Z][\p{L}\p{N}.'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'-]*){0,4})/gu,
  /\b(?:business|company|brand)\s+(?:is\s+)?(?:called|named)\s+([A-Z][\p{L}\p{N}.'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'-]*){0,4})/gu,
  /\b(?:a|an|the)\s+(?:[\p{L}\p{N}-]+\s+){0,3}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|firm)\s+(?:called|named)\s+([A-Z][\p{L}\p{N}.'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'-]*){0,4})/gu,
];

const STANDALONE_BUSINESS_NAME =
  /([A-Z][\p{L}\p{N}.'-]*(?:\s+(?:&\s+)?[A-Z][\p{L}\p{N}.'-]*){0,4}),\s+(?:a|an)\s+(?:[\p{L}\p{N}-]+\s+){0,3}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|gym)\b/gu;

const OFFER_PATTERNS = [
  /\b(a|an)\s+((?:[\p{L}\p{N}-]+\s+){0,3}(?:business|cafe|café|restaurant|shop|store|agency|studio|bakery|clinic|salon|gym))\b/giu,
  /\b(?:we|I)\s+(?:offer|sell)\s+((?:[\p{L}\p{N}-]+\s+){0,3}[\p{L}\p{N}-]+)/giu,
  /\b(?:business|company|brand|bakery|shop|store|restaurant|agency|studio)\s+(?:offer(?:s|ing)?|sell(?:s|ing)?)\s+((?:[\p{L}\p{N}-]+\s+){0,3}[\p{L}\p{N}-]+)/giu,
];

const LOCATION_PATTERNS = [
  /\b(?:located in|based in|operate(?:s|ing)? in|serve(?:s|ing)? customers? (?:in|across)|customers in|across)\s+([A-Z][\p{L}-]*(?:\s+[A-Z][\p{L}-]*){0,2})/gu,
  /\bin\s+([A-Z][\p{L}-]*(?:\s+[A-Z][\p{L}-]*){0,2})/gu,
];

function uniqueEvidence(entries) {
  const seen = new Set();

  return entries.filter((entry) => {
    const key = `${entry.value.toLowerCase()}|${entry.quote}`;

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
      const value = match[valueGroup]?.trim();

      if (!value) continue;

      // The quote is always copied directly from the original request.
      evidence.push({
        value,
        quote: match[0].trim(),
      });
    }
  }

  return uniqueEvidence(evidence);
}

function collectStandaloneBusinessName(requestText) {
  const evidence = [];

  STANDALONE_BUSINESS_NAME.lastIndex = 0;

  for (const match of requestText.matchAll(STANDALONE_BUSINESS_NAME)) {
    const value = match[1]?.trim();

    if (!value) continue;

    // The validator checks the surrounding business context itself.
    evidence.push({
      value,
      quote: value,
    });
  }

  return uniqueEvidence(evidence);
}

function oneUnambiguousItem(slotId, evidence) {
  if (evidence.length === 0) return null;

  const distinctValues = new Set(
    evidence.map((entry) => entry.value.toLowerCase())
  );

  // Do not choose between multiple possible names or locations.
  if (distinctValues.size !== 1) return null;

  return {
    slotId,
    status: "Unclear",
    value: evidence[0].value,
    evidence,
  };
}

export function extractRuleBasedItems(requestText, slots) {
  if (typeof requestText !== "string") {
    throw new TypeError("requestText must be a string");
  }

  if (!Array.isArray(slots)) {
    throw new TypeError("slots must be an array");
  }

  const allowedSlots = new Set(slots.map((slot) => slot.id));
  const items = [];

  if (allowedSlots.has("business_name")) {
    const namedEvidence = collectEvidence(
      requestText,
      BUSINESS_NAME_PATTERNS
    );

    const standaloneEvidence =
      collectStandaloneBusinessName(requestText);

    const item = oneUnambiguousItem(
      "business_name",
      uniqueEvidence([...namedEvidence, ...standaloneEvidence])
    );

    if (item) items.push(item);
  }

  if (allowedSlots.has("business_offers")) {
    const evidence = [
    ...collectEvidence(requestText, [OFFER_PATTERNS[0]], 2),
    ...collectEvidence(requestText, OFFER_PATTERNS.slice(1), 1),
    ];

    const item = oneUnambiguousItem(
      "business_offers",
      uniqueEvidence(evidence)
    );

    if (item) items.push(item);
  }

  if (allowedSlots.has("location_market")) {
    const item = oneUnambiguousItem(
      "location_market",
      collectEvidence(requestText, LOCATION_PATTERNS)
    );

    if (item) items.push(item);
  }

  return items;
}
