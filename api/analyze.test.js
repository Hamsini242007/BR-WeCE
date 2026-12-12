
/*global process*/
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

  if (apiKey === undefined) delete process.env.ADAPTION_API_KEY;
  else process.env.ADAPTION_API_KEY = apiKey;

  if (fetchImpl) globalThis.fetch = fetchImpl;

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

function assertValidFallback(res) {
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mode, "fallback");
  assert.deepEqual(res.body.items, []);
  assert.ok(Array.isArray(res.body.results));
  assert.ok(res.body.results.length > 0);
  assert.ok(
    res.body.results.every((item) => item.status === "Missing")
  );
  assert.ok(Array.isArray(res.body.vagueMatches));
  assert.equal(typeof res.body.warning, "string");
}

test("rejects methods other than POST", async () => {
  const res = await invoke({ method: "GET" });
  assert.equal(res.statusCode, 405);
  assert.equal(res.body.error, "Method not allowed");
});

test("rejects missing or blank request text", async () => {
  for (const requestText of [undefined, "", "   ", 42]) {
    const res = await invoke({ body: { requestText } });
    assert.equal(res.statusCode, 400);
  }
});

test("rejects requests above the 20,000 character limit", async () => {
  const res = await invoke({
    body: { requestText: "x".repeat(20001) },
  });
  assert.equal(res.statusCode, 413);
});

test("returns fallback without an API key", async () => {
  const requestText =
    "Build a modern website for my bakery quickly with a gallery.";

  const res = await invoke({ body: { requestText } });

  assertValidFallback(res);
  assert.deepEqual(
    res.body.vagueMatches.map((item) => item.text),
    ["modern", "quickly"]
  );
  assert.match(res.body.warning, /not configured/);
});

test("falls back when the AI API returns HTTP 500", async () => {
  const res = await invoke({
    apiKey: "test-key",
    body: { requestText: "Build a bakery website." },
    fetchImpl: async () => ({
      ok: false,
      status: 500,
    }),
  });

  assertValidFallback(res);
  assert.match(res.body.warning, /AI extraction failed/);
});

test("falls back when the AI API returns invalid JSON", async () => {
  const res = await invoke({
    apiKey: "test-key",
    body: { requestText: "Build a bakery website." },
    fetchImpl: async () => ({
      ok: true,
      json: async () => {
        throw new SyntaxError("Invalid JSON");
      },
    }),
  });

  assertValidFallback(res);
});

test("falls back when the AI response has an unexpected structure", async () => {
  const res = await invoke({
    apiKey: "test-key",
    body: { requestText: "Build a bakery website." },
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

  assertValidFallback(res);
});

test("falls back when the AI response has no message content", async () => {
  const res = await invoke({
    apiKey: "test-key",
    body: { requestText: "Build a bakery website." },
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [],
      }),
    }),
  });

  assertValidFallback(res);
});
