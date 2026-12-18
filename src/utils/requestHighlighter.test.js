import test from "node:test";
import assert from "node:assert/strict";
import { getHighlightedRequest } from "./requestHighlighter.js";

function statusAt(parts, text, occurrence = 0) {
  let seen = 0;
  for (const part of parts) {
    if (part.text.includes(text)) {
      if (seen === occurrence) return part.status;
      seen += 1;
    }
  }
  return undefined;
}

test("highlights only each extracted value when evidence is shared", () => {
  const request = "modern 5-page website";
  const parts = getHighlightedRequest(request, [
    {
      status: "Confirmed",
      evidence: [{ value: "5", quote: request }],
    },
    {
      status: "Unclear",
      evidence: [{ value: "modern", quote: request }],
    },
  ]);

  assert.equal(statusAt(parts, "5"), "Confirmed");
  assert.equal(statusAt(parts, "modern"), "Vague");
  assert.equal(parts.find((part) => part.text.includes("website"))?.status, null);
});

test("highlights only the business type and name when the quote is shared", () => {
  const request = "my bakery named LOCOPOCO";
  const parts = getHighlightedRequest(request, [
    { status: "Confirmed", evidence: [{ value: "bakery", quote: request }] },
    { status: "Confirmed", evidence: [{ value: "LOCOPOCO", quote: request }] },
  ]);

  assert.equal(statusAt(parts, "bakery"), "Confirmed");
  assert.equal(statusAt(parts, "LOCOPOCO"), "Confirmed");
  assert.equal(parts.find((part) => part.text.includes("my"))?.status, null);
});

test("falls back to highlighting the full quote when evidence has no value", () => {
  const request = "make it modern";
  const parts = getHighlightedRequest(request, [
    { status: "Unclear", evidence: [{ value: null, quote: request }] },
  ]);

  assert.ok(parts.every((part) => part.status === "Unclear"));
});

test("vague highlighting is scoped to an Unclear extracted value", () => {
  const request = "modern 5-page website";
  const parts = getHighlightedRequest(request, [
    { status: "Confirmed", evidence: [{ value: "5", quote: request }] },
    { status: "Unclear", evidence: [{ value: "modern", quote: request }] },
  ]);

  assert.equal(statusAt(parts, "modern"), "Vague");
  assert.equal(statusAt(parts, "5"), "Confirmed");
});

test("a brand name containing a vague-word lexicon entry is not marked vague", () => {
  const request = "Modern Bakery";
  const parts = getHighlightedRequest(request, [
    { status: "Confirmed", evidence: [{ value: "Modern Bakery", quote: request }] },
  ]);

  assert.equal(statusAt(parts, "Modern Bakery"), "Confirmed");
});
