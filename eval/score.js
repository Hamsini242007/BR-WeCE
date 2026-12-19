import { readFileSync } from "node:fs";
import { checkSlots } from "../src/utils/slotChecker.js";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

export const cases = read("./cases.json");
const slots = read("../src/data/decisionSlots.json");

// Scores the checker against hand-written "ideal model" output, so no API call
// is needed and the result is the same on every run.
export function score() {
  const wronglyConfirmed = [];
  const wronglyMissed = [];
  const otherMismatch = [];
  let total = 0;

  for (const { id, requestText, modelItems, expected } of cases) {
    const results = checkSlots({ requestText, extractedItems: modelItems, slots });

    for (const [slotId, want] of Object.entries(expected)) {
      const got = results.find((result) => result.slotId === slotId)?.status;
      total += 1;
      if (got === want) continue;

      const key = `${id}:${slotId}`;
      if (got === "Confirmed") wronglyConfirmed.push(key);
      else if (want === "Confirmed") wronglyMissed.push(key);
      else otherMismatch.push(key);
    }
  }

  return { total, wronglyConfirmed, wronglyMissed, otherMismatch };
}
