import { findVagueWords } from "./vagueWordMatcher.js";

/**
 * Builds non-overlapping text segments for the original request.
 *
 * When evidence has a verified value, only that value receives the slot's
 * status. This matters when one quote supports multiple decision slots with
 * different classifications (for example, "modern 5-page website").
 * Ambiguous evidence without a value still highlights its full quote.
 */
export function getHighlightedRequest(request, results) {
  const matches = [];

  for (const item of results) {
    for (const evidence of item.evidence || []) {
      if (typeof evidence.quote !== "string" || !evidence.quote) continue;

      let from = 0;
      while (from < request.length) {
        const quoteStart = request.indexOf(evidence.quote, from);
        if (quoteStart === -1) break;

        const extractedValue =
          typeof evidence.value === "string" ? evidence.value : "";
        const valueOffset = extractedValue
          ? evidence.quote.indexOf(extractedValue)
          : -1;
        const evidenceStatus =
          item.status === "Unclear" && findVagueWords(extractedValue).length > 0
            ? "Vague"
            : item.status;

        if (valueOffset >= 0) {
          // Highlight every occurrence of the value within this quote, not
          // unrelated words that happen to share the supporting sentence.
          let valueFrom = 0;
          while (valueFrom < evidence.quote.length) {
            const localStart = evidence.quote.indexOf(extractedValue, valueFrom);
            if (localStart === -1) break;
            matches.push({
              start: quoteStart + localStart,
              end: quoteStart + localStart + extractedValue.length,
              status: evidenceStatus,
            });
            valueFrom = localStart + Math.max(extractedValue.length, 1);
          }
        } else {
          // No specific value means the model identified a topic but could
          // not resolve it. Keep the full supporting quote visible.
          matches.push({
            start: quoteStart,
            end: quoteStart + evidence.quote.length,
            status: evidenceStatus,
          });
        }

        from = quoteStart + Math.max(evidence.quote.length, 1);
      }
    }
  }

  const boundaries = new Set([0, request.length]);
  for (const match of matches) {
    boundaries.add(match.start);
    boundaries.add(match.end);
  }

  const points = [...boundaries].sort((a, b) => a - b);

  return points.slice(0, -1).map((start, index) => {
    const end = points[index + 1];
    const active = matches.filter(
      (match) => match.start < end && match.end > start
    );

    let status = null;
    if (active.some((match) => match.status === "Vague")) {
      status = "Vague";
    } else if (active.some((match) => match.status === "Unclear")) {
      status = "Unclear";
    } else if (active.some((match) => match.status === "Confirmed")) {
      status = "Confirmed";
    }

    return { text: request.slice(start, end), status, key: `${start}-${end}` };
  });
}
