
import test from "node:test";
import assert from "node:assert/strict";

import { findVagueWords } from "./vagueWordMatcher.js";

test("detects all four configured vague terms", () => {
  const result = findVagueWords(
    "Build a modern, simple website quickly. ASAP."
  );

  assert.deepEqual(
    result.map((item) => item.term),
    ["modern", "simple", "quickly", "asap"]
  );
});

test("detects terms regardless of capitalization", () => {
  const result = findVagueWords("MODERN SIMPLE asap QUICKLY");

  assert.equal(result.length, 4);
});

test("does not match terms inside larger words", () => {
  const result = findVagueWords(
    "modernize simplicity quicklyness"
  );

  assert.equal(result.length, 0);
});

test("detects repeated occurrences separately", () => {
  const result = findVagueWords(
    "A modern website with a modern design."
  );

  assert.equal(result.length, 2);
});

test("returns exact positions in the original text", () => {
  const request = "Build a modern website.";
  const result = findVagueWords(request);

  assert.equal(
    request.slice(result[0].start, result[0].end),
    "modern"
  );
});

test("handles very short requests", () => {
  assert.deepEqual(findVagueWords("Hi"), []);
});

test("handles empty and invalid input", () => {
  assert.deepEqual(findVagueWords(""), []);
  assert.deepEqual(findVagueWords(null), []);
  assert.deepEqual(findVagueWords(undefined), []);
});

test("returns no matches when the request has no vague terms", () => {
  assert.deepEqual(
    findVagueWords("Create a website with three pages."),
    []
  );
});


test("detects common subjective and non-specific project wording", () => {
  const result = findVagueWords(
    `Make it user-friendly, intuitive, clean, professional, seamless,
     affordable, scalable, and ready soon.`
  );

  assert.deepEqual(
    result.map((item) => item.term),
    ["user-friendly", "intuitive", "clean", "professional", "seamless", "affordable", "scalable", "soon"]
  );
});

test("detects phrase variants and punctuation without matching larger words", () => {
  const result = findVagueWords(
    "Make it easy to use; deliver as soon as possible. Avoid fastfood and modernization."
  );

  assert.deepEqual(
    result.map((item) => item.term),
    ["easy to use", "as soon as possible"]
  );
});

test("does not flag concrete requirements merely because they are specific", () => {
  assert.deepEqual(
    findVagueWords("Build 5 pages, support mobile screens, and use HTTPS."),
    []
  );
});


test("detects additional subjective wording used in client briefs", () => {
  const result = findVagueWords(
    "Use a premium, elegant and minimalistic design with excellent performance and a flawless user experience. Make it work smoothly with basic SEO and readable typography."
  );

  assert.deepEqual(
    result.map((item) => item.term),
    ["premium", "elegant", "minimalistic", "excellent", "flawless", "smoothly", "basic", "readable"]
  );
});


test("detects subjective food/design wording such as tasty", () => {
  assert.equal(findVagueWords("It should look tasty.")[0].term, "tasty");
});
