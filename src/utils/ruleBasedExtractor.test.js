import test from "node:test";
import assert from "node:assert/strict";

import { extractRuleBasedItems } from "./ruleBasedExtractor.js";
import { checkSlots } from "./slotChecker.js";
import fullDecisionSlots from "../data/decisionSlots.json" with { type: "json" };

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

  const { items, results } = analyse(request);

  // The regex fallback can surface candidates and exact quotes, but it does
  // not make semantic confirmations when the AI path is unavailable.
  assert.equal(items.find((item) => item.slotId === "business_name").evidence[0].value, "GreenLeaf Cafe");
  assert.equal(items.find((item) => item.slotId === "business_offers").evidence[0].value, "vegetarian cafe");
  assert.equal(items.find((item) => item.slotId === "location_market").evidence[0].value, "Manipal");
  assert.equal(findResult(results, "business_name").status, "Confirmed");
  assert.equal(findResult(results, "business_offers").status, "Confirmed");
  assert.equal(findResult(results, "location_market").status, "Confirmed");
});

test("extracts a business name stated using 'called'", () => {
  const request = "I own a bakery called Crumb & Co.";

  const { items, results } = analyse(request);

  const candidate = items.find((item) => item.slotId === "business_name");
  const result = findResult(results, "business_name");

  assert.equal(candidate.evidence[0].value, "Crumb & Co");
  assert.equal(result.status, "Confirmed");
  assert.ok(request.includes(result.evidence[0].quote));
});

test("extracts a directly stated offering", () => {
  const request = "We offer cakes and pastries.";

  const { items, results } = analyse(request);

  const candidate = items.find((item) => item.slotId === "business_offers");
  const result = findResult(results, "business_offers");

  assert.ok(candidate);
  assert.equal(candidate.evidence[0].value, "cakes and pastries");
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


test("fallback extracts at least 20 explicit requirements from a detailed request", () => {
  const request = `GreenLeaf Cafe, a vegetarian cafe in Manipal. Our target audience is students and families. The main goal is to attract more customers. The website should have exactly 4 pages: Home, Menu, About and Contact pages. Include a gallery and a contact form with name, email and message fields. We need online payments via Razorpay. The admin can manage products and orders. Integrate Google Maps and WhatsApp. The site must support English and Kannada. Use a minimalist design with green and white as the primary colours. Use our existing logo. Make it responsive for mobile and desktop. We will provide the website text. We need a privacy policy. Use React for the frontend. The domain name is greenleaf.example. Host on Vercel. Include SEO and Google Analytics. The site must use HTTPS. Our budget is ₹15,000. The deadline is 20 January 2027. We need 2 rounds of revisions. Communicate via email. The project is considered done when all 4 pages are delivered.`;

  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });
  const confirmed = results.filter((item) => item.status === "Confirmed");

  assert.ok(items.length >= 20, `Expected at least 20 extracted candidates, got ${items.length}`);
  assert.ok(confirmed.length >= 20, `Expected at least 20 confirmed requirements, got ${confirmed.length}`);

  for (const item of confirmed) {
    assert.ok(item.value);
    assert.ok(item.evidence.length > 0);
    for (const evidence of item.evidence) {
      assert.ok(request.includes(evidence.quote));
      assert.ok(evidence.quote.includes(evidence.value));
    }
  }
});

test("keeps flexible budgets and subjective design terms Unclear", () => {
  const request = "Build a modern website for my bakery. My budget is flexible.";
  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });

  assert.equal(results.find((item) => item.slotId === "look_and_feel").status, "Unclear");
  assert.equal(results.find((item) => item.slotId === "budget").status, "Unclear");
});
