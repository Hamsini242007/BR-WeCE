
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
