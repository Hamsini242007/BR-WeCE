
/* global process */
import test from "node:test";
import assert from "node:assert/strict";
import handler from "./analyze.js";

function responseRecorder() {
  return {
    statusCode: 200,
    body: undefined,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function invoke({
  method = "POST",
  body,
  apiKey,
  fetchImpl,
} = {}) {
  const previousKey = process.env.ADAPTION_API_KEY;
  const previousFetch = globalThis.fetch;

  if (apiKey === undefined) {
    delete process.env.ADAPTION_API_KEY;
  } else {
    process.env.ADAPTION_API_KEY = apiKey;
  }

  if (fetchImpl) {
    globalThis.fetch = fetchImpl;
  }

  const req = { method, body };
  const res = responseRecorder();

  try {
    await handler(req, res);
    return res;
  } finally {
    if (previousKey === undefined) {
      delete process.env.ADAPTION_API_KEY;
    } else {
      process.env.ADAPTION_API_KEY = previousKey;
    }

    globalThis.fetch = previousFetch;
  }
}

function assertValidFallback(res, requestText) {
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mode, "fallback");

  assert.ok(Array.isArray(res.body.items));
  assert.ok(Array.isArray(res.body.results));
  assert.ok(res.body.results.length > 0);
  assert.ok(Array.isArray(res.body.vagueMatches));
  assert.equal(typeof res.body.warning, "string");

  // Every extracted candidate must contain evidence copied
  // directly from the original request.
  for (const item of res.body.items) {
    assert.ok(Array.isArray(item.evidence));

    for (const evidence of item.evidence) {
      assert.ok(
        requestText.includes(evidence.quote),
        `Evidence quote not found in request: ${evidence.quote}`
      );
    }
  }

  // Every slot must have a valid status.
  for (const result of res.body.results) {
    assert.ok(
      ["Confirmed", "Unclear", "Missing"].includes(result.status)
    );
  }
}

const fallbackRequest =
  "My bakery is called Crumb & Co. We offer vegetarian cakes. We are based in London.";

test("rejects methods other than POST", async () => {
  const res = await invoke({ method: "GET" });

  assert.equal(res.statusCode, 405);
  assert.equal(res.body.error, "Method not allowed");
});

test("rejects missing or blank request text", async () => {
  for (const requestText of [undefined, "", "   ", 42]) {
    const res = await invoke({
      body: { requestText },
    });

    assert.equal(res.statusCode, 400);
  }
});

test("rejects requests above the 20,000 character limit", async () => {
  const res = await invoke({
    body: {
      requestText: "x".repeat(20001),
    },
  });

  assert.equal(res.statusCode, 413);
});

test("uses rule-based extraction when the API key is missing", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    body: { requestText },
  });

  assertValidFallback(res, requestText);

  // The fallback extractor should produce candidates
  // instead of returning an empty extraction.
  assert.ok(
    res.body.items.length > 0,
    "Expected rule-based extraction to produce candidates"
  );

  assert.match(res.body.warning, /not configured/);
});

test("falls back when the AI API returns HTTP 500", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async () => ({
      ok: false,
      status: 500,
    }),
  });

  assertValidFallback(res, requestText);

  assert.ok(res.body.items.length > 0);
  assert.match(res.body.warning, /AI extraction failed/);
});

test("falls back when the AI API returns invalid JSON", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async () => ({
      ok: true,
      json: async () => {
        throw new SyntaxError("Invalid JSON");
      },
    }),
  });

  assertValidFallback(res, requestText);
  assert.ok(res.body.items.length > 0);
});

test("falls back when the AI response has an unexpected structure", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                unexpected: [],
              }),
            },
          },
        ],
      }),
    }),
  });

  assertValidFallback(res, requestText);
  assert.ok(res.body.items.length > 0);
});

test("falls back when the AI response has no message content", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [],
      }),
    }),
  });

  assertValidFallback(res, requestText);
  assert.ok(res.body.items.length > 0);
});
test("falls back when the AI request times out", async () => {
  const requestText = fallbackRequest;

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async (_url, options) => {
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.signal.aborted, false);

      // Simulate the timeout aborting the provider request.
      throw new DOMException(
        "The operation was aborted",
        "AbortError"
      );
    },
  });

  assertValidFallback(res, requestText);
  assert.ok(res.body.items.length > 0);
  assert.match(res.body.warning, /AI extraction failed/);
});
test("rejects fabricated AI evidence and never exposes raw model output", async () => {
  const requestText = "I need a website for my bakery.";

  const fabricatedOutput = {
    items: [
      {
        slotId: "business_name",
        status: "Confirmed",
        value: "LOCOPOCO",
        evidence: [
          {
            value: "LOCOPOCO",
            quote: "My business is called LOCOPOCO.",
          },
        ],
      },
    ],
  };

  const res = await invoke({
    apiKey: "test-key",
    body: { requestText },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify(fabricatedOutput),
            },
          },
        ],
      }),
    }),
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mode, "ai");

  const businessName = res.body.results.find(
    (item) => item.slotId === "business_name"
  );

  // Fabricated evidence must not confirm a business name.
  assert.equal(businessName.status, "Missing");
  assert.equal(businessName.value, null);

  // The API must not expose the original model output.
  assert.deepEqual(res.body.items, res.body.results);
  assert.equal(JSON.stringify(res.body).includes("LOCOPOCO"), false);
});

test("expanded fallback confirms more than 20 facts when the API key is missing", async () => {
  const requestText = `GreenLeaf Cafe, a vegetarian cafe in Manipal. Our target audience is students and families. The main goal is to attract more customers. The website should have exactly 4 pages: Home, Menu, About and Contact pages. Include a gallery and a contact form with name, email and message fields. We need online payments via Razorpay. The admin can manage products and orders. Integrate Google Maps and WhatsApp. The site must support English and Kannada. Use a minimalist design with green and white as the primary colours. Use our existing logo. Make it responsive for mobile and desktop. We will provide the website text. We need a privacy policy. Use React for the frontend. The domain name is greenleaf.example. Host on Vercel. Include SEO and Google Analytics. The site must use HTTPS. Our budget is ₹15,000. The deadline is 20 January 2027. We need 2 rounds of revisions. Communicate via email. The project is considered done when all 4 pages are delivered.`;

  const res = await invoke({ body: { requestText } });
  assertValidFallback(res, requestText);

  const confirmed = res.body.results.filter((item) => item.status === "Confirmed");
  assert.ok(confirmed.length >= 20, `Expected at least 20 confirmed facts, got ${confirmed.length}`);
  assert.equal(res.body.mode, "fallback");
});
