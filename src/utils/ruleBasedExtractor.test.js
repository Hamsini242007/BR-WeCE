
import test from "node:test";
import assert from "node:assert/strict";

import { extractRuleBasedItems } from "./ruleBasedExtractor.js";
import { checkSlots } from "./slotChecker.js";

const slots = [
  {
    id: "business_name",
    category: "Business and audience",
    label: "Business name",
    question: "What is your business name?",
  },
  {
    id: "business_offers",
    category: "Business and audience",
    label: "What the business offers",
    question: "What products or services does your business offer?",
  },
  {
    id: "location_market",
    category: "Business and audience",
    label: "Location or market",
    question: "Which location or market does your business serve?",
  },
];

function analyse(requestText) {
  const items = extractRuleBasedItems(requestText, slots);

  return {
    items,
    results: checkSlots({
      requestText,
      extractedItems: items,
      slots,
    }),
  };
}

function findResult(results, slotId) {
  return results.find((item) => item.slotId === slotId);
}

test("extracts explicit business name, type, and location", () => {
  const request =
    "GreenLeaf Cafe, a vegetarian cafe in Manipal.";

  const { results } = analyse(request);

  assert.equal(
    findResult(results, "business_name").value,
    "GreenLeaf Cafe"
  );

  assert.equal(
    findResult(results, "business_offers").value,
    "vegetarian cafe"
  );

  assert.equal(
    findResult(results, "location_market").value,
    "Manipal"
  );

  assert.ok(results.every((item) => item.status === "Confirmed"));
});

test("extracts a business name stated using 'called'", () => {
  const request = "I own a bakery called Crumb & Co.";

  const { results } = analyse(request);

  const result = findResult(results, "business_name");

  assert.equal(result.status, "Confirmed");
  assert.equal(result.value, "Crumb & Co.");
  assert.ok(request.includes(result.evidence[0].quote));
});

test("extracts a directly stated offering", () => {
  const request = "We offer cakes and pastries.";

  const { results } = analyse(request);

  const result = findResult(results, "business_offers");

  assert.ok(result);
  assert.equal(result.status, "Confirmed");
  assert.ok(request.includes(result.evidence[0].quote));
});

test("does not invent details from a very short request", () => {
  const { items, results } = analyse("Hi.");

  assert.deepEqual(items, []);
  assert.ok(results.every((item) => item.status === "Missing"));
});

test("does not treat a competitor as the business name", () => {
  const { results } = analyse(
    "Our main competitor is Green Oven."
  );

  assert.equal(
    findResult(results, "business_name").status,
    "Missing"
  );
});

test("does not choose between contradictory locations", () => {
  const { items, results } = analyse(
    "We are based in Manipal and also based in Bengaluru."
  );

  assert.equal(
    items.some((item) => item.slotId === "location_market"),
    false
  );

  assert.equal(
    findResult(results, "location_market").status,
    "Missing"
  );
});

test("every generated quote exists verbatim in the request", () => {
  const request =
    "UrbanNest, a home decor business based in Bengaluru.";

  const { items } = analyse(request);

  for (const item of items) {
    for (const evidence of item.evidence) {
      assert.ok(request.includes(evidence.quote));
      assert.ok(evidence.value);
    }
  }
});
