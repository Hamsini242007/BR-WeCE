// Fixed, rule-based lexicon. Keep these terms explicit and test every addition.
export const VAGUE_TERMS = [
  "modern",
  "simple",
  "ASAP",
  "quickly",
  "quick",
  "fast",
  "soon",
  "later",
  "easy",
  "easy to use",
  "easy-to-use",
  "user-friendly",
  "user friendly",
  "intuitive",
  "clean",
  "minimal",
  "minimalist",
  "minimalistic",
  "premium",
  "elegant",
  "flawless",
  "excellent",
  "basic",
  "readable",
  "smoothly",
  "sleek",
  "stylish",
  "beautiful",
  "tasty",
  "attractive",
  "stunning",
  "engaging",
  "appealing",
  "professional",
  "high-quality",
  "high quality",
  "great",
  "best",
  "seamless",
  "smooth",
  "robust",
  "scalable",
  "flexible",
  "efficient",
  "affordable",
  "reasonable",
  "cheap",
  "expensive",
  "secure",
  "reliable",
  "optimized",
  "optimised",
  "as needed",
  "eventually",
  "shortly",
  "as soon as possible",
  "state of the art",
  "cutting-edge",
  "to be decided",
  "tbd",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const alternatives = [...new Set(VAGUE_TERMS)]
  .sort((a, b) => b.length - a.length)
  .map(escapeRegex)
  .join("|");
const vaguePattern = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`,
  "giu"
);

export function findVagueWords(requestText) {
  if (typeof requestText !== "string" || requestText.length === 0) {
    return [];
  }

  const matches = [];
  const pattern = new RegExp(vaguePattern.source, vaguePattern.flags);
  let match;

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
