import test from "node:test";
import assert from "node:assert/strict";
import slots from "../data/decisionSlots.json" with { type: "json" };
import { buildExtractionPrompt } from "./extractionPrompt.js";

test("provides all actual slot definitions including purpose", () => {
  const prompt = buildExtractionPrompt(slots);
  assert.equal(slots.length, 47);
  for (const slot of slots) {
    assert.ok(slot.purpose, `${slot.id} needs a purpose`);
    assert.ok(prompt.includes(slot.id));
    assert.ok(prompt.includes(slot.purpose));
  }
});

test("requires one output record per slot and grouped evidence", () => {
  const prompt = buildExtractionPrompt(slots);
  assert.match(prompt, /Never create two output records with the same slotId/);
  assert.match(prompt, /all evidence for one decision slot inside that slot's evidence array/);
  assert.match(prompt, /preserve each conflicting statement as separate evidence/);
  assert.match(prompt, /A sentence or quote may contain facts for several slots/);
  assert.match(prompt, /vague adjective affects only the requirement it describes/);
  assert.match(prompt, /Respect explicit negative statements/);
  assert.match(prompt, /Multiple distinct values for one slot are NOT automatically contradictory/);
  assert.match(prompt, /collection-style slots/);
  assert.match(prompt, /genuinely incompatible values/);
});

test("does not ask the model to write the final brief", () => {
  assert.match(buildExtractionPrompt(slots), /never write a brief/);
});

test("rejects slot definitions without purpose", () => {
  assert.throws(() => buildExtractionPrompt([{ id: "x", category: "c", label: "l", question: "q" }]), TypeError);
});
