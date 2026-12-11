import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots } from "./slotChecker.js";

const selected = slots.filter((slot) => ["business_name_type", "number_of_pages", "revision_rounds", "deadline"].includes(slot.id));
const run = (requestText, extractedItems) => checkSlots({ requestText, extractedItems, slots: selected });
const find = (results, id) => results.find((item) => item.slotId === id);

test("confirms one slot with exact evidence", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name_type", status: "Confirmed", value: "ABC Bakery", evidence: [{ value: "ABC Bakery", quote: "My business is ABC Bakery" }] }]);
  assert.equal(find(results, "business_name_type").status, "Confirmed");
});

test("combines multiple values belonging to the same slot", () => {
  const request = "The site must have a contact form and an enquiry form.";
  const results = checkSlots({ requestText: request, slots: [slots.find((s) => s.id === "contact_form")], extractedItems: [{ slotId: "contact_form", status: "Confirmed", value: "contact and enquiry forms", evidence: [{ value: "contact form", quote: "contact form" }, { value: "enquiry form", quote: "enquiry form" }] }] });
  assert.equal(results.length, 1);
  assert.equal(results[0].evidence.length, 2);
});

test("preserves contradictory values as evidence in one slot", () => {
  const request = "I expect 2 rounds of revisions. Later, 3 rounds of revisions would be acceptable.";
  const results = run(request, [{ slotId: "revision_rounds", status: "Unclear", value: null, evidence: [{ value: "2 rounds", quote: "2 rounds of revisions" }, { value: "3 rounds", quote: "3 rounds of revisions would be acceptable" }] }]);
  const slot = find(results, "revision_rounds");
  assert.equal(slot.status, "Unclear");
  assert.equal(slot.value, null);
  assert.equal(slot.evidence.length, 2);
});

test("rejects repeated slot IDs rather than creating duplicate result records", () => {
  const repeated = ["business_name_type", "business_name_type"].map((slotId) => ({ slotId, status: "Confirmed", value: "ABC", evidence: [{ value: "ABC", quote: "ABC" }] }));
  assert.throws(() => run("ABC", repeated), /Duplicate slotId/);
});

test("does not confirm fabricated quotes", () => {
  const results = run("My business is ABC Bakery.", [{ slotId: "business_name_type", status: "Confirmed", value: "XYZ Cafe", evidence: [{ value: "XYZ Cafe", quote: "My business is XYZ Cafe" }] }]);
  assert.equal(find(results, "business_name_type").status, "Missing");
  assert.equal(find(results, "business_name_type").evidence.length, 0);
});

test("does not accept a page count as a deadline", () => {
  const results = run("Make 3 pages for my website.", [{ slotId: "deadline", status: "Confirmed", value: "3 pages", evidence: [{ value: "3 pages", quote: "Make 3 pages" }] }]);
  assert.equal(find(results, "deadline").status, "Unclear");
});

test("marks absent slots Missing for the rule-based fallback", () => {
  const results = run("Website.", []);
  assert.equal(find(results, "deadline").status, "Missing");
});

test("handles very short and contradictory input without inventing evidence", () => {
  assert.equal(find(run("Hi", []), "number_of_pages").status, "Missing");
});
