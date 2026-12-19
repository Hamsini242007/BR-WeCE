/**
 * Negation guard for BriefReady.
 *
 * Deterministic check that runs AFTER the model and BEFORE a value may stay
 * Confirmed. It looks at the original request around the quoted evidence, so
 * a negation that sits outside the model's (shortest) quote is still seen.
 *
 * Fail-safe rule: when unsure, report "not affirmed" so the slot becomes
 * Unclear. A false Unclear costs one client question; a false Confirmed
 * reverses the client's intent.
 *
 * Result per evidence entry:
 *   "affirmed"        no negation in scope
 *   "negated"         exactly one negation in scope ("Do not include X")
 *   "double_negative" two or more cues in scope ("can't live without X")
 *   "mixed"           the value is negated in one place and affirmed in another
 */

// Phrases that contain a negation word but do not negate (masked before scanning).
const NON_NEGATING = [
  /\bnot\s+(?:only|just|merely)\b/gi,
  /\bno\s+(?:later|sooner|more|less|fewer|greater|higher|lower)\s+than\b/gi,
  /\bnot\s+(?:later|sooner|more|less|fewer|greater|higher|lower)\s+than\b/gi,
  /\bnot\s+(?:to\s+)?exceed(?:ing)?\b/gi,
  /\bno\s+(?:doubt|problem)\b/gi,
];

const CUES = [
  /\b(?:not|never|no|none|nothing|neither|nor|without|cannot|nobody)\b/gi,
  /\b[a-z]+n['’]t\b/gi,
  /\b(?:exclud(?:e|es|ed|ing)|except(?:ing)?|omit(?:s|ted|ting)?|avoid(?:s|ed|ing)?|skip(?:s|ped|ping)?|ignor(?:e|es|ed|ing)|drop(?:s|ped|ping)?|remov(?:e|es|ed|ing))\b/gi,
  /\b(?:instead\s+of|rather\s+than|leave\s+out|left\s+out|no\s+longer)\b/gi,
];

// A clause break ends the scope of a negation: "Do not add a blog, but add a gallery".
const SCOPE_BREAK = /\b(?:but|however|although|though|whereas|yet)\b/gi;
// "..., add X" / "..., we want X": a comma followed by a fresh verb or subject.
const COMMA_RESET =
  /,\s*(?:and\s+)?(?:please\s+)?(?:also\s+)?(?:i|we|you|it|they|add|include|use|build|make|create|want|need|must|should|have)\b/gi;

const mask = (text, re) => text.replace(re, (m) => " ".repeat(m.length));

function sentenceBounds(text, start, end) {
  const isBreak = (i) =>
    text[i] === "\n" || (/[.!?;]/.test(text[i]) && (i + 1 >= text.length || /\s/.test(text[i + 1])));
  let s = start;
  while (s > 0 && !isBreak(s - 1)) s -= 1;
  let e = end;
  while (e < text.length && !isBreak(e)) e += 1;
  return { start: s, end: e };
}

function lastIndexOfMatch(text, re) {
  let last = -1;
  re.lastIndex = 0;
  for (const m of text.matchAll(re)) last = m.index + m[0].length;
  return last;
}

function countCues(text) {
  let masked = text;
  for (const re of NON_NEGATING) masked = mask(masked, re);
  const hits = new Set();
  for (const re of CUES) {
    re.lastIndex = 0;
    for (const m of masked.matchAll(re)) {
      // "no longer" also matches "no"; count each start position once.
      hits.add(m.index);
      // skip overlap: a multi-word cue starting earlier absorbs inner words
    }
  }
  // Collapse overlapping hits from multi-word cues ("no longer" vs "no").
  const sorted = [...hits].sort((a, b) => a - b);
  let count = 0;
  let prevEnd = -1;
  for (const idx of sorted) {
    if (idx < prevEnd) continue;
    const word = /^(?:instead\s+of|rather\s+than|leave\s+out|left\s+out|no\s+longer|[\w’']+)/i.exec(
      masked.slice(idx)
    )[0];
    prevEnd = idx + word.length;
    count += 1;
  }
  return count;
}

/** Negation count in the clause that governs text[start, end). */
export function negationScope(text, start, end) {
  const sent = sentenceBounds(text, start, end);

  const before = text.slice(sent.start, start);
  const clauseFrom = Math.max(
    lastIndexOfMatch(before, SCOPE_BREAK),
    lastIndexOfMatch(before, COMMA_RESET),
    0
  );
  const pre = before.slice(clauseFrom);

  // After the value only a cue right next to it counts ("gateway is not required").
  const afterRaw = text.slice(end, sent.end);
  const stop = afterRaw.search(/,|\b(?:but|however|although|though|whereas|yet|and|or)\b/i);
  const afterClause = stop === -1 ? afterRaw : afterRaw.slice(0, stop);
  const post = afterClause.split(/\s+/).filter(Boolean).slice(0, 4).join(" ");

  return {
    cues: countCues(pre) + countCues(post),
    sentence: { start: sent.start, end: sent.end },
  };
}

function findAll(text, needle) {
  const spans = [];
  if (!needle) return spans;
  const lower = text.toLowerCase();
  const n = needle.toLowerCase();
  let from = 0;
  for (;;) {
    const i = lower.indexOf(n, from);
    if (i === -1) break;
    const before = lower[i - 1];
    const after = lower[i + n.length];
    const wordChar = /[\p{L}\p{N}]/u;
    const okBefore = !before || !wordChar.test(before) || !wordChar.test(n[0]);
    const okAfter = !after || !wordChar.test(after) || !wordChar.test(n[n.length - 1]);
    if (okBefore && okAfter) spans.push([i, i + n.length]);
    from = i + Math.max(n.length, 1);
  }
  return spans;
}

/**
 * Classify one evidence entry against the original request.
 * Returns { state, sentence } where sentence is the verbatim sentence to show
 * as evidence when the entry is not plainly affirmed.
 */
export function classifyEvidence(requestText, { quote, value }) {
  const spans = [];

  // 1. Every place the quote occurs, narrowed to the value inside it if present.
  const valueInQuote =
    typeof value === "string" && value ? quote.toLowerCase().indexOf(value.toLowerCase()) : -1;
  for (const [qs] of findAllRaw(requestText, quote)) {
    spans.push(
      valueInQuote >= 0
        ? [qs + valueInQuote, qs + valueInQuote + value.length]
        : [qs, qs + quote.length]
    );
  }

  // 2. Every other mention of the value (catches "Include X. ... Do not include X.").
  if (typeof value === "string" && /\p{L}/u.test(value)) {
    for (const [s, e] of findAll(requestText, value)) {
      if (!spans.some(([a, b]) => a === s && b === e)) spans.push([s, e]);
    }
  }

  let negated = 0;
  let affirmed = 0;
  let double = 0;
  let sentence = null;

  for (const [s, e] of spans) {
    const { cues, sentence: sent } = negationScope(requestText, s, e);
    if (cues === 0) {
      affirmed += 1;
      continue;
    }
    if (cues === 1) negated += 1;
    else double += 1;
    sentence ??= sent;
  }

  let state = "affirmed";
  if (double > 0) state = "double_negative";
  else if (negated > 0 && affirmed > 0) state = "mixed";
  else if (negated > 0) state = "negated";

  return {
    state,
    sentence: sentence ? requestText.slice(sentence.start, sentence.end).trim() : null,
  };
}

function findAllRaw(text, needle) {
  const out = [];
  if (!needle) return out;
  let from = 0;
  for (;;) {
    const i = text.indexOf(needle, from);
    if (i === -1) break;
    out.push([i]);
    from = i + Math.max(needle.length, 1);
  }
  return out;
}
