/*global process*/
import test from "node:test";
import assert from "node:assert/strict";
import handler from "./analyze.js";

function responseRecorder() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function invoke({ method = "POST", body, apiKey } = {}) {
  const previousKey = process.env.ADAPTION_API_KEY;
  if (apiKey === undefined) delete process.env.ADAPTION_API_KEY;
  else process.env.ADAPTION_API_KEY = apiKey;
  const req = { method, body };
  const res = responseRecorder();
  try {
    await handler(req, res);
    return res;
  } finally {
    if (previousKey === undefined) delete process.env.ADAPTION_API_KEY;
    else process.env.ADAPTION_API_KEY = previousKey;
  }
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
  const res = await invoke({ body: { requestText: "x".repeat(20001) } });
  assert.equal(res.statusCode, 413);
});

test("returns a fail-closed fallback and fixed-lexicon vague matches without an API key", async () => {
  const requestText = "Build a modern website for my bakery quickly with a gallery.";
  const res = await invoke({ body: { requestText } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mode, "fallback");
  assert.equal(res.body.items.length, 0);
  assert.ok(res.body.results.every((item) => item.status === "Missing"));
  assert.deepEqual(res.body.vagueMatches.map((item) => item.text), ["modern", "quickly"]);
  assert.match(res.body.warning, /not configured/);
});
