import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots, valueExistsInQuote } from "./slotChecker.js";

const slot = (id) => slots.find((entry) => entry.id === id);
const run = (requestText, extractedItems, selectedSlots = slots) =>
  checkSlots({ requestText, extractedItems, slots: selectedSlots });
const find = (results, id) => results.find((entry) => entry.slotId === id);

const locoPocoRequest =
  "I need a modern 5-page website for my bakery named LOCOPOCO. It should launch by 30 June 2026 and have online payments. My budget is ₹50,000.";

const locoPocoItems = [
  {
    slotId: "business_name",
    status: "Confirmed",
    value: "LOCOPOCO",
    evidence: [{ value: "LOCOPOCO", quote: "my bakery named LOCOPOCO" }],
  },
  {
    slotId: "business_offers",
    status: "Confirmed",
    value: "bakery",
    evidence: [{ value: "bakery", quote: "my bakery named LOCOPOCO" }],
  },
  {
    slotId: "number_of_pages",
    status: "Confirmed",
    value: "5",
    evidence: [{ value: "5", quote: "modern 5-page website" }],
  },
  {
    slotId: "look_and_feel",
    status: "Unclear",
    value: "modern",
    evidence: [{ value: "modern", quote: "modern 5-page website" }],
  },
  {
    slotId: "online_selling_payments",
    status: "Confirmed",
    value: "online payments",
    evidence: [{ value: "online payments", quote: "have online payments" }],
  },
  {
    slotId: "budget",
    status: "Confirmed",
    value: "₹50,000",
    evidence: [{ value: "₹50,000", quote: "My budget is ₹50,000" }],
  },
  {
    slotId: "deadline",
    status: "Confirmed",
    value: "30 June 2026",
    evidence: [{ value: "30 June 2026", quote: "launch by 30 June 2026" }],
  },
];

test("LOCOPOCO: extracts business name and business type from shared evidence", () => {
  const results = run(locoPocoRequest, locoPocoItems);
  assert.equal(find(results, "business_name").status, "Confirmed");
  assert.equal(find(results, "business_name").value, "LOCOPOCO");
  assert.equal(find(results, "business_offers").status, "Confirmed");
  assert.equal(find(results, "business_offers").value, "bakery");
});

test("LOCOPOCO: vague design wording does not downgrade explicit page count", () => {
  const results = run(locoPocoRequest, locoPocoItems);
  assert.equal(find(results, "number_of_pages").status, "Confirmed");
  assert.equal(find(results, "number_of_pages").value, "5");
  assert.equal(find(results, "look_and_feel").status, "Unclear");
  assert.equal(find(results, "look_and_feel").value, null);
});

test("LOCOPOCO: independently confirms payments, budget, and deadline", () => {
  const results = run(locoPocoRequest, locoPocoItems);
  for (const id of ["online_selling_payments", "budget", "deadline"]) {
    assert.equal(find(results, id).status, "Confirmed", `${id} should be confirmed`);
  }
});

test("one exact quote may support multiple independent decision slots", () => {
  const request = "my bakery named LOCOPOCO";
  const results = run(request, locoPocoItems.slice(0, 2), [slot("business_name"), slot("business_offers")]);
  assert.deepEqual(results.map((entry) => entry.status), ["Confirmed", "Confirmed"]);
});

test("a quote containing vague wording does not affect an unrelated slot value", () => {
  const request = "modern 5-page website";
  const results = run(request, [
    { slotId: "number_of_pages", status: "Confirmed", value: "5", evidence: [{ value: "5", quote: request }] },
    { slotId: "look_and_feel", status: "Unclear", value: "modern", evidence: [{ value: "modern", quote: request }] },
  ], [slot("number_of_pages"), slot("look_and_feel")]);
  assert.equal(results[0].status, "Confirmed");
  assert.equal(results[1].status, "Unclear");
});

test("does not require a slot-specific phrase pattern when value and quote are verified", () => {
  const request = "my bakery named LOCOPOCO";
  const result = run(request, [{
    slotId: "business_offers",
    status: "Confirmed",
    value: "bakery",
    evidence: [{ value: "bakery", quote: request }],
  }], [slot("business_offers")]);
  assert.equal(result[0].status, "Confirmed");
});

test("rejects fabricated quotes without failing the entire analysis", () => {
  const request = "My business is LOCOPOCO.";
  const results = run(request, [
    { slotId: "business_name", status: "Confirmed", value: "LOCOPOCO", evidence: [{ value: "LOCOPOCO", quote: "My business is FAKECO" }] },
    { slotId: "budget", status: "Confirmed", value: "₹50,000", evidence: [{ value: "₹50,000", quote: "My budget is ₹50,000" }] },
  ], [slot("business_name"), slot("budget")]);
  assert.equal(results[0].status, "Missing");
  assert.equal(results[1].status, "Missing");
});

test("keeps a slot Unclear when the extracted value is not present in its exact quote", () => {
  const request = "I need a bakery website.";
  const results = run(request, [{
    slotId: "business_offers",
    status: "Confirmed",
    value: "restaurant",
    evidence: [{ value: "restaurant", quote: request }],
  }], [slot("business_offers")]);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].value, null);
});

test("a fabricated evidence item does not erase a separate valid evidence item", () => {
  const request = "My business is LOCOPOCO.";
  const results = run(request, [{
    slotId: "business_name",
    status: "Confirmed",
    value: "LOCOPOCO",
    evidence: [
      { value: "LOCOPOCO", quote: "My business is LOCOPOCO" },
      { value: "FAKECO", quote: "My business is FAKECO" },
    ],
  }], [slot("business_name")]);
  assert.equal(results[0].status, "Confirmed");
  assert.equal(results[0].value, "LOCOPOCO");
  assert.equal(results[0].evidence.length, 1);
});

test("does not confirm a model-classified Unclear requirement", () => {
  const request = "a modern website";
  const results = run(request, [{
    slotId: "look_and_feel",
    status: "Unclear",
    value: "modern",
    evidence: [{ value: "modern", quote: request }],
  }], [slot("look_and_feel")]);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].value, null);
});

test("retains multiple compatible values for collection-style slots", () => {
  const request = "Include a gallery and a booking system.";
  const results = run(request, [{
    slotId: "key_features",
    status: "Confirmed",
    value: null,
    evidence: [
      { value: "gallery", quote: "a gallery" },
      { value: "booking system", quote: "a booking system" },
    ],
  }], [slot("key_features")]);
  assert.equal(results[0].status, "Confirmed");
  assert.equal(results[0].value, "gallery; booking system");
});

test("keeps contradictory deadlines Unclear", () => {
  const request = "Launch by 30 June 2026, or 15 July 2026 if delayed.";
  const results = run(request, [{
    slotId: "deadline",
    status: "Confirmed",
    evidence: [
      { value: "30 June 2026", quote: "30 June 2026" },
      { value: "15 July 2026", quote: "15 July 2026" },
    ],
  }], [slot("deadline")]);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].value, null);
});

test("duplicate records for one slot are merged conservatively", () => {
  const request = "LOCOPOCO is a bakery.";
  const results = run(request, [
    { slotId: "business_name", status: "Confirmed", evidence: [{ value: "LOCOPOCO", quote: "LOCOPOCO" }] },
    { slotId: "business_name", status: "Unclear", evidence: [{ value: "bakery", quote: "a bakery" }] },
  ], [slot("business_name")]);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].evidence.length, 2);
});

test("unknown model slots are ignored and remain Missing", () => {
  const results = run("Hello", [{
    slotId: "not_a_real_slot",
    status: "Confirmed",
    evidence: [{ value: "Hello", quote: "Hello" }],
  }], [slot("business_name")]);
  assert.equal(results[0].status, "Missing");
});

test("absent slots remain Missing", () => {
  const results = run("A website please.", [], [slot("business_name"), slot("budget")]);
  assert.deepEqual(results.map((entry) => entry.status), ["Missing", "Missing"]);
});

test("value matching respects token boundaries and punctuation", () => {
  assert.equal(valueExistsInQuote("5", "a 5-page website"), true);
  assert.equal(valueExistsInQuote("5", "a 50-page website"), false);
  assert.equal(valueExistsInQuote("₹50,000", "budget: ₹50,000"), true);
});

test("does not confirm a slot when its evidence contains no supported value", () => {
  const request = "The website should be easy to use.";
  const results = run(request, [{
    slotId: "look_and_feel",
    status: "Confirmed",
    value: null,
    evidence: [{ value: null, quote: request }],
  }], [slot("look_and_feel")]);
  assert.equal(results[0].status, "Unclear");
  assert.equal(results[0].value, null);
});
