
import test from "node:test";
import assert from "node:assert/strict";

import { checkSlots } from "./slotChecker.js";

const slots = [
  {
    id: "business_name_type",
    category: "Business and audience",
    label: "Business name and type",
    question: "What is your business name and type?",
  },
  {
    id: "number_of_pages",
    category: "Scope and features",
    label: "Number of pages",
    question: "How many pages are required?",
  },
  {
    id: "deadline",
    category: "Budget and timeline",
    label: "Deadline",
    question: "What is the deadline?",
  },
  {
    id: "budget",
    category: "Budget and timeline",
    label: "Budget",
    question: "What is the budget?",
  },
  {
    id: "revision_rounds",
    category: "Project management",
    label: "Revision rounds",
    question: "How many revision rounds are expected?",
  },
  {
    id: "look_and_feel",
    category: "Design",
    label: "Look and feel",
    question: "What visual style or look and feel do you want?",
  },
];

function runCheck(requestText, extractedItems) {
  return checkSlots({ requestText, extractedItems, slots });
}

function getSlot(results, slotId) {
  return results.find((item) => item.slotId === slotId);
}

test("confirms a value when its exact quote and value are supported", () => {
  const results = runCheck(
    "My business is ABC Bakery.",
    [
      {
        slotId: "business_name_type",
        status: "Confirmed",
        value: "ABC Bakery",
        quote: "My business is ABC Bakery",
      },
    ]
  );

  assert.equal(getSlot(results, "business_name_type").status, "Confirmed");
});

test("rejects a fabricated quote", () => {
  const results = runCheck(
    "My business is ABC Bakery.",
    [
      {
        slotId: "business_name_type",
        status: "Confirmed",
        value: "XYZ Cafe",
        quote: "My business is XYZ Cafe",
      },
    ]
  );

  assert.equal(getSlot(results, "business_name_type").status, "Missing");
});

test("does not accept a page count as a deadline", () => {
  const results = runCheck(
    "Make 3 pages for my website.",
    [
      {
        slotId: "deadline",
        status: "Confirmed",
        value: "3 pages",
        quote: "Make 3 pages",
      },
    ]
  );

  assert.equal(getSlot(results, "deadline").status, "Unclear");
  assert.equal(getSlot(results, "deadline").value, null);
});

test("confirms a page count when the quote supports it", () => {
  const results = runCheck(
    "The website should have 3 pages.",
    [
      {
        slotId: "number_of_pages",
        status: "Confirmed",
        value: "3 pages",
        quote: "3 pages",
      },
    ]
  );

  assert.equal(getSlot(results, "number_of_pages").status, "Confirmed");
});

test("does not confirm a deadline from the word quickly", () => {
  const results = runCheck(
    "I need the website quickly.",
    [
      {
        slotId: "deadline",
        status: "Confirmed",
        value: "quickly",
        quote: "quickly",
      },
    ]
  );

  assert.equal(getSlot(results, "deadline").status, "Unclear");
});

test("does not confirm a flexible budget as a numeric budget", () => {
  const results = runCheck(
    "My budget is flexible.",
    [
      {
        slotId: "budget",
        status: "Confirmed",
        value: "flexible",
        quote: "budget is flexible",
      },
    ]
  );

  assert.equal(getSlot(results, "budget").status, "Unclear");
});

test("confirms a budget when a currency amount is quoted", () => {
  const results = runCheck(
    "My budget is ₹50,000.",
    [
      {
        slotId: "budget",
        status: "Confirmed",
        value: "₹50,000",
        quote: "budget is ₹50,000",
      },
    ]
  );

  assert.equal(getSlot(results, "budget").status, "Confirmed");
});

test("marks contradictory confirmed values as unclear", () => {
  const results = runCheck(
    "The website needs 3 pages, or perhaps 5 pages.",
    [
      {
        slotId: "number_of_pages",
        status: "Confirmed",
        value: "3 pages",
        quote: "3 pages",
      },
      {
        slotId: "number_of_pages",
        status: "Confirmed",
        value: "5 pages",
        quote: "5 pages",
      },
    ]
  );

  assert.equal(getSlot(results, "number_of_pages").status, "Unclear");
});

test("preserves a valid unclear item", () => {
  const results = runCheck(
    "My budget is flexible.",
    [
      {
        slotId: "budget",
        status: "Unclear",
        value: null,
        quote: "budget is flexible",
      },
    ]
  );

  assert.equal(getSlot(results, "budget").status, "Unclear");
});

test("marks a slot missing when no evidence exists", () => {
  const results = runCheck("Hello.", []);

  assert.equal(getSlot(results, "deadline").status, "Missing");
});

test("handles a very short request", () => {
  const results = runCheck("Website.", []);

  assert.equal(getSlot(results, "number_of_pages").status, "Missing");
});

test("rejects invalid function arguments", () => {
  assert.throws(
    () => checkSlots({ requestText: null, extractedItems: [], slots }),
    TypeError
  );

  assert.throws(
    () => checkSlots({ requestText: "Hello", extractedItems: null, slots }),
    TypeError
  );
});
test("demotes a confirmed vague design value to unclear", () => {
  const results = runCheck(
    "I want it to look modern.",
    [
      {
        slotId: "look_and_feel",
        status: "Confirmed",
        value: "modern",
        quote: "I want it to look modern.",
      },
    ]
  );

  const result = getSlot(results, "look_and_feel");

  assert.equal(result.status, "Unclear");
  assert.equal(result.value, null);
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].quote, "I want it to look modern.");
});
