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


test("second-stage fallback extracts the detailed GreenLeaf request accurately", () => {
  const request = `I need a modern, visually stunning and user-friendly e-commerce website for my business, GreenLeaf Naturals, which sells organic skincare products in Bengaluru. Our target audience is women aged 18–35 who prefer natural and cruelty-free skincare products.

The website should have Home, About Us, Shop, Product Details, Cart, Checkout and Contact pages. Customers must be able to browse products by category, search for products, add items to their cart and place orders online. Integrate Razorpay for payments.

Use React for the frontend and Node.js with Express for the backend. Use MongoDB for the database. The website must be responsive and work smoothly on mobile, tablet and desktop devices.

Use pastel green, white and beige as the primary colours. The design should look premium, elegant and minimalistic. Use attractive product photographs and readable typography.

Our budget is flexible, but ideally around ₹75,000. The project should be completed by 15 February 2027. We would prefer delivery as quickly as possible.

We will provide the product photographs and product descriptions, but we need assistance writing the homepage content. The website should include basic SEO, Google Analytics integration and HTTPS security.

We expect excellent performance and a flawless user experience. We would like three rounds of revisions after the initial design. Our preferred communication method is WhatsApp. The project will be considered complete when all agreed features are implemented, tested and deployed.

We also need domain registration, hosting setup and one month of post-launch support.`;

  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });
  const result = (id) => results.find((item) => item.slotId === id);
  const confirmed = results.filter((item) => item.status === "Confirmed");

  assert.ok(confirmed.length >= 20, `Expected at least 20 confirmed slots, got ${confirmed.length}`);
  assert.equal(result("business_name").value, "GreenLeaf Naturals");
  assert.equal(result("business_offers").value, "organic skincare products");
  assert.match(result("page_list").value, /Home, About Us, Shop, Product Details, Cart, Checkout and Contact/);
  assert.match(result("platform_tech_stack").value, /React/);
  assert.match(result("platform_tech_stack").value, /Node\.js/);
  assert.match(result("platform_tech_stack").value, /Express/);
  assert.match(result("platform_tech_stack").value, /MongoDB/);
  assert.equal(result("colour_palette").status, "Confirmed");
  assert.equal(result("look_and_feel").status, "Unclear");
  assert.equal(result("budget").status, "Unclear");
  assert.equal(result("communication_channel").value, "WhatsApp");
  assert.equal(result("revision_rounds").value, "three");
  assert.equal(result("hosting").status, "Confirmed");
  assert.equal(result("post_launch_support").status, "Confirmed");

  for (const item of confirmed) {
    assert.ok(item.evidence.length > 0, `${item.slotId} must have evidence`);
    for (const evidence of item.evidence) {
      assert.ok(request.includes(evidence.quote), `${item.slotId} quote must be verbatim`);
      assert.ok(evidence.quote.includes(evidence.value), `${item.slotId} value must occur in its quote`);
    }
  }

  assert.doesNotMatch(result("integrations").value, /WhatsApp/);
  assert.equal(result("key_features").value.includes("implemented, tested and deployed"), false);
});

test("does not classify a definition-of-done sentence as a website feature", () => {
  const request = "The project is complete when all agreed features are implemented, tested and deployed.";
  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });

  assert.equal(results.find((item) => item.slotId === "key_features").status, "Missing");
  assert.equal(results.find((item) => item.slotId === "definition_of_done").status, "Confirmed");
});


test("Namak brief: extracts the name, audience, menu goal, payment exclusion, suppliers and uncertainty", () => {
  const request = "I need a website my business , Namak , which is a restaurant . People who visit our restaurant are mainly college students . I have an unlimited budget . I want the website to just show the menu . Images and writing will be provided by nithika , my teammate . It should look tasty . We just want to show our dishes, so we don't want online payments. We would like this before December 2026.";
  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });
  const result = (id) => results.find((item) => item.slotId === id);

  assert.equal(result("business_name").value, "Namak");
  assert.equal(result("business_name").status, "Confirmed");
  assert.equal(result("business_offers").value, "restaurant");
  assert.equal(result("target_audience").value, "college students");
  assert.equal(result("primary_goal").status, "Confirmed");
  assert.match(result("primary_goal").value, /show the menu/);
  assert.match(result("primary_goal").value, /show our dishes/);
  assert.equal(result("online_selling_payments").status, "Confirmed");
  assert.match(result("online_selling_payments").value, /don't want online payments/i);
  assert.equal(result("budget").status, "Unclear");
  assert.equal(result("text_supplier").value, "nithika");
  assert.equal(result("images_video_supplier").value, "nithika");
  assert.equal(result("look_and_feel").status, "Unclear");
  assert.equal(result("deadline").status, "Unclear");

  for (const item of results.filter((entry) => entry.status !== "Missing")) {
    for (const evidence of item.evidence) {
      assert.ok(request.includes(evidence.quote), `${item.slotId} quote must be exact`);
      if (evidence.value) assert.ok(evidence.quote.toLowerCase().includes(evidence.value.toLowerCase()));
    }
  }
});

test("does not mark a positive payment requirement when the request explicitly rejects payments", () => {
  const request = "We do not want online payments on the website.";
  const items = extractRuleBasedItems(request, fullDecisionSlots);
  const results = checkSlots({ requestText: request, extractedItems: items, slots: fullDecisionSlots });
  const result = results.find((item) => item.slotId === "online_selling_payments");
  assert.equal(result.status, "Confirmed");
  assert.match(result.value, /do not want online payments/i);
});
