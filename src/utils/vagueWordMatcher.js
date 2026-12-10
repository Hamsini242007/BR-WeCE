
export const VAGUE_TERMS = [
  "modern",
  "simple",
  "ASAP",
  "quickly",
];

const vaguePattern = new RegExp(
  `\\b(${VAGUE_TERMS.join("|")})\\b`,
  "gi"
);

export function findVagueWords(requestText) {
  if (typeof requestText !== "string" || requestText.length === 0) {
    return [];
  }

  const matches = [];
  let match;

  // Create a fresh regex so repeated calls start from the beginning.
  const pattern = new RegExp(vaguePattern.source, vaguePattern.flags);

  while ((match = pattern.exec(requestText)) !== null) {
    matches.push({
      term: match[0].toLowerCase(),
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return matches;
}
