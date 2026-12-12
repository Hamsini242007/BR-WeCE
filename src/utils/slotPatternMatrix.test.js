import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { checkSlots, SLOT_EVIDENCE_PATTERNS } from "./slotChecker.js";
import { SLOT_EVIDENCE_FIXTURES } from "./slotPatternMatrix.fixtures.js";

// These phrases intentionally satisfy more than one slot. Each overlap is
// legitimate because the same quoted requirement directly supplies both facts.
const LEGITIMATE_OVERLAPS = [
  {
    quote: "Integrate Google Analytics for visitor tracking",
    value: "Google Analytics",
    slotIds: ["integrations", "analytics"],
  },
  {
    quote: "The contact form is a key feature",
    value: "contact form",
    slotIds: ["contact_form", "key_features"],
  },
  {
    quote: "Use example.com as an inspiration website",
    value: "example.com",
    slotIds: ["competitors_inspiration", "reference_websites"],
  },
  {
    quote: "The WordPress admin panel lets us update content",
    value: "WordPress",
    slotIds: ["platform_tech_stack", "content_management"],
  },
];

function matchingSlotIds(quote) {
  return Object.entries(SLOT_EVIDENCE_PATTERNS)
    .filter(([, pattern]) => pattern.test(quote))
    .map(([slotId]) => slotId);
}

function validateAgainstSlot(fixture, targetSlotId) {
  const [result] = checkSlots({
    requestText: fixture.quote,
    extractedItems: [{
      slotId: targetSlotId,
      status: "Confirmed",
      value: fixture.value,
      evidence: [{ value: fixture.value, quote: fixture.quote }],
    }],
    slots,
  }).filter((item) => item.slotId === targetSlotId);

  return result.status;
}

test("matrix contains exactly one valid evidence fixture for each of the 47 slots", () => {
  assert.equal(slots.length, 47);
  assert.equal(SLOT_EVIDENCE_FIXTURES.length, 47);
  assert.deepEqual(
    SLOT_EVIDENCE_FIXTURES.map((fixture) => fixture.slotId).sort(),
    slots.map((slot) => slot.id).sort(),
  );

  for (const fixture of SLOT_EVIDENCE_FIXTURES) {
    assert.ok(fixture.quote.length > 0, `${fixture.slotId} needs a quote`);
    assert.ok(
      fixture.quote.includes(fixture.value),
      `${fixture.slotId}: value must occur verbatim in its quote`,
    );
    assert.ok(
      SLOT_EVIDENCE_PATTERNS[fixture.slotId].test(fixture.quote),
      `${fixture.slotId}: intended evidence must match its own pattern`,
    );
  }
});

test("47 × 47 pattern matrix rejects every unrelated fixture match", () => {
  const unexpected = [];

  for (const fixture of SLOT_EVIDENCE_FIXTURES) {
    const matches = matchingSlotIds(fixture.quote);
    for (const targetSlotId of matches) {
      if (targetSlotId !== fixture.slotId) {
        unexpected.push({ evidenceFor: fixture.slotId, alsoMatches: targetSlotId, quote: fixture.quote });
      }
    }
  }

  assert.deepEqual(unexpected, [], `Unexpected pattern overlaps:\n${JSON.stringify(unexpected, null, 2)}`);
});

test("47 × 47 validator matrix confirms only the intended slot", () => {
  const failures = [];

  for (const fixture of SLOT_EVIDENCE_FIXTURES) {
    for (const targetSlot of slots) {
      const actual = validateAgainstSlot(fixture, targetSlot.id);
      const expected = targetSlot.id === fixture.slotId ? "Confirmed" : "Unclear";
      if (actual !== expected) {
        failures.push({ evidenceFor: fixture.slotId, testedAgainst: targetSlot.id, expected, actual, quote: fixture.quote });
      }
    }
  }

  assert.deepEqual(failures, [], `Cross-slot validator failures:\n${JSON.stringify(failures, null, 2)}`);
});

test("documented legitimate overlaps are detected and accepted only by their listed slots", () => {
  for (const overlap of LEGITIMATE_OVERLAPS) {
    assert.deepEqual(
      matchingSlotIds(overlap.quote).sort(),
      [...overlap.slotIds].sort(),
      `Pattern overlap changed for: ${overlap.quote}`,
    );

    for (const slotId of overlap.slotIds) {
      const status = validateAgainstSlot(overlap, slotId);
      assert.equal(status, "Confirmed", `${slotId} should accept: ${overlap.quote}`);
    }

    for (const slot of slots) {
      if (overlap.slotIds.includes(slot.id)) continue;
      assert.equal(
        validateAgainstSlot(overlap, slot.id),
        "Unclear",
        `${slot.id} must reject unrelated overlap evidence: ${overlap.quote}`,
      );
    }
  }
});
