// Issue #49: the homepage calls it "your own errand agent", matching the launch wording.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const home = readFileSync(join(ROOT, "index.html"), "utf8");

test("homepage says 'your own errand agent', not 'errand service'", () => {
  assert.match(home, /go through your own errand agent, which Pland helps you set up when you join\./);
  assert.doesNotMatch(home, /errand service/i);
});

test("homepage names no errand partner company", () => {
  assert.doesNotMatch(home, /Instinct/);
});
