import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { score } from "./score.js";

const baseline = JSON.parse(readFileSync(new URL("./baseline.json", import.meta.url), "utf8"));
const current = score();

for (const kind of ["wronglyConfirmed", "wronglyMissed", "otherMismatch"]) {
  test(`eval set: no new ${kind} results`, () => {
    const added = current[kind].filter((key) => !baseline[kind].includes(key));
    assert.deepEqual(added, []);
  });
}
