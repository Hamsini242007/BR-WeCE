/* global process */
import { writeFileSync } from "node:fs";
import { score } from "./score.js";

const { total, ...failures } = score();
const failed = Object.values(failures).flat().length;

console.log(`Slot checks: ${total}, passed: ${total - failed}`);
for (const [name, keys] of Object.entries(failures)) {
  console.log(`\n${name}: ${keys.length}`);
  for (const key of keys) console.log(`  ${key}`);
}

// `npm run eval -- --update` records the current failures as the baseline.
if (process.argv.includes("--update")) {
  writeFileSync(new URL("./baseline.json", import.meta.url), `${JSON.stringify(failures, null, 2)}\n`);
  console.log("\nBaseline updated.");
}
