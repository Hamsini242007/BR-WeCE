import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { classifyEvidence } from "./negationGuard.js";
import { checkSlots } from "./slotChecker.js";
import { extractRuleBasedItems } from "./ruleBasedExtractor.js";

const slots = JSON.parse(readFileSync(new URL("../data/decisionSlots.json", import.meta.url), "utf8"));
const state = (text, value, quote = value) => classifyEvidence(text, { quote, value }).state;
const run = (requestText, items) => checkSlots({ requestText, extractedItems: items, slots });
const slot = (results, id) => results.find((r) => r.slotId === id);
const item = (slotId, value, quote = value) => ({
  slotId, status: "Confirmed", value, evidence: [{ value, quote }],
});

// --- direct negation -------------------------------------------------------
for (const [text, value] of [
  ["Do not include a payment gateway.", "payment gateway"],
  ["Please don't add a blog.", "blog"],
  ["We never want a login system.", "login system"],
  ["Build it without a shopping cart.", "shopping cart"],
  ["Exclude the gallery page.", "gallery"],
  ["No blog is needed.", "blog"],
  ["The payment gateway is not required.", "payment gateway"],
  ["We don't need analytics, SEO or a blog.", "blog"],
]) {
  test(`direct negation: "${text}"`, () => assert.equal(state(text, value), "negated"));
}

// --- scope: negation must not leak into unrelated requirements --------------
test("negation ends at 'but'", () =>
  assert.equal(state("Do not include a blog, but add a contact form.", "contact form"), "affirmed"));
test("negation ends at a new sentence", () =>
  assert.equal(state("No blog. We want a gallery.", "gallery"), "affirmed"));
test("negation ends at comma + new verb", () =>
  assert.equal(state("Don't include a blog, add a gallery.", "gallery"), "affirmed"));
test("'not only ... but also' is not a negation", () =>
  assert.equal(state("It should not only look good but also include a gallery.", "gallery"), "affirmed"));
test("'no later than' is not a negation", () =>
  assert.equal(state("Deliver no later than 20 January 2027.", "20 January 2027"), "affirmed"));
test("plain affirmative stays affirmed", () =>
  assert.equal(state("The website must have a contact form.", "contact form"), "affirmed"));

// --- double negatives -------------------------------------------------------
for (const [text, value] of [
  ["We can't live without a gallery.", "gallery"],
  ["It is not true that we don't want a blog.", "blog"],
  ["Never exclude the contact form.", "contact form"],
]) {
  test(`double negative: "${text}"`, () => assert.equal(state(text, value), "double_negative"));
}

// --- contradictions ---------------------------------------------------------
test("same value affirmed and negated is mixed", () =>
  assert.equal(
    state("Include a payment gateway. Actually, do not include a payment gateway.", "payment gateway"),
    "mixed"
  ));

// --- slotChecker integration (quote outside the negation) -------------------
test("model confirms a negated feature -> Unclear, original sentence kept as evidence", () => {
  const text = "Build a bakery website. Do not include a payment gateway.";
  const r = slot(run(text, [item("online_selling_payments", "payment gateway")]), "online_selling_payments");
  assert.equal(r.status, "Unclear");
  assert.equal(r.value, null);
  assert.equal(r.negation, "negated");
  assert.equal(r.evidence[0].quote, "Do not include a payment gateway");
  assert.ok(text.includes(r.evidence[0].quote)); // still an exact substring
});

test("negated item among valid ones: valid ones stay Confirmed, negated one is excluded", () => {
  const text = "Pages: Home, Menu and Contact. No blog.";
  const r = slot(
    run(text, [{
      slotId: "page_list", status: "Confirmed", value: null,
      evidence: [
        { value: "Home", quote: "Home" },
        { value: "Menu", quote: "Menu" },
        { value: "blog", quote: "No blog" },
      ],
    }]),
    "page_list"
  );
  assert.equal(r.status, "Confirmed");
  assert.equal(r.value, "Home; Menu");
  assert.deepEqual(r.exclusions.map((e) => e.value), ["blog"]);
});

test("contradictory statements -> Unclear, never Confirmed", () => {
  const text = "Include a payment gateway. Actually, do not include a payment gateway.";
  const r = slot(run(text, [item("online_selling_payments", "payment gateway", "Include a payment gateway")]), "online_selling_payments");
  assert.equal(r.status, "Unclear");
  assert.equal(r.negation, "contradictory");
});

test("double negative -> Unclear", () => {
  const text = "We can't live without a gallery.";
  const r = slot(run(text, [item("key_features", "gallery")]), "key_features");
  assert.equal(r.status, "Unclear");
  assert.equal(r.negation, "double_negative");
});

test("unflagged confirmed values are unchanged (no extra fields)", () => {
  const text = "The website must have a contact form.";
  const r = slot(run(text, [item("contact_form", "contact form")]), "contact_form");
  assert.equal(r.status, "Confirmed");
  assert.equal("negation" in r, false);
  assert.equal("exclusions" in r, false);
});

test("AI-invented value without evidence still cannot enter (existing rule intact)", () => {
  const r = slot(run("Do not include a payment gateway.", [item("online_selling_payments", "Stripe", "Stripe")]), "online_selling_payments");
  assert.notEqual(r.status, "Confirmed");
});

// --- fallback path goes through the same guard ------------------------------
test("rule-based fallback: negated payment gateway is not Confirmed", () => {
  const text = "Build a website for my bakery. Do not include a payment gateway.";
  const results = run(text, extractRuleBasedItems(text, slots));
  assert.notEqual(slot(results, "online_selling_payments").status, "Confirmed");
});
