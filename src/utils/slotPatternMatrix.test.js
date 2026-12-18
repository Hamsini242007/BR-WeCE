import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots } from "./slotChecker.js";

// This replaces the former 47 x 47 regex-pattern matrix. The validator no
// longer attempts to infer slot semantics from handcrafted phrase patterns.
// Its responsibility is to verify evidence supplied by semantic extraction.

test("all 47 decision slots can be independently validated from shared evidence", () => {
  assert.equal(slots.length, 47);
  const request = "my bakery named LOCOPOCO; modern 5-page website";
  const items = [
    { slotId: "business_name", status: "Confirmed", evidence: [{ value: "LOCOPOCO", quote: "my bakery named LOCOPOCO" }] },
    { slotId: "business_offers", status: "Confirmed", evidence: [{ value: "bakery", quote: "my bakery named LOCOPOCO" }] },
    { slotId: "number_of_pages", status: "Confirmed", evidence: [{ value: "5", quote: "modern 5-page website" }] },
    { slotId: "look_and_feel", status: "Unclear", evidence: [{ value: "modern", quote: "modern 5-page website" }] },
  ];

  const results = checkSlots({ requestText: request, extractedItems: items, slots });
  const status = Object.fromEntries(results.map((item) => [item.slotId, item.status]));

  assert.equal(status.business_name, "Confirmed");
  assert.equal(status.business_offers, "Confirmed");
  assert.equal(status.number_of_pages, "Confirmed");
  assert.equal(status.look_and_feel, "Unclear");
  assert.equal(results.filter((item) => item.status === "Missing").length, 43);
});
