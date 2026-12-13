// Issue #56: the "iPhones at home?" choices do not overlap, all say "iPhones",
// and every submitted value starts with "yes" or "no" so the waitlist's
// yes/no reading (PlandAutomation waitlist `_yes_no`) keeps the invite order right.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const home = readFileSync(join(ROOT, "index.html"), "utf8");

function iosOptions() {
  const select = home.match(/<select id="ios"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(select, "index.html has the #ios select");
  return [...select[1].matchAll(/<option([^>]*)>([^<]*)<\/option>/g)].map((m) => {
    const v = m[1].match(/value="([^"]*)"/);
    return { value: v ? v[1] : m[2], text: m[2] };
  });
}

test("#ios keeps the empty placeholder first", () => {
  const opts = iosOptions();
  assert.deepEqual(opts[0], { value: "", text: "Select…" });
});

test("every #ios answer value starts with yes or no", () => {
  const answers = iosOptions().slice(1);
  assert.ok(answers.length > 0);
  for (const o of answers) {
    assert.match(o.value, /^(yes|no)/, `option "${o.text}" submits "${o.value}"`);
  }
});

test("#ios choices are the three agreed answers", () => {
  assert.deepEqual(iosOptions().slice(1), [
    { value: "yes-all", text: "Yes, all iPhones" },
    { value: "yes-some", text: "Some iPhones" },
    { value: "no", text: "No iPhones" },
  ]);
  assert.doesNotMatch(home, /Mostly iOS|No \/ mixed/);
});

// The browser check (scripts/capture.mjs) fills in and submits the real form;
// every #ios answer it picks or expects in the payload must be a live option value.
test("scripts/capture.mjs selects and expects only current #ios values", () => {
  const capture = readFileSync(join(ROOT, "scripts/capture.mjs"), "utf8");
  const values = new Set(iosOptions().slice(1).map((o) => o.value));
  const picked = [...capture.matchAll(/selectOption\("#ios",\s*"([^"]*)"\)/g)].map((m) => m[1]);
  const expected = [...capture.matchAll(/\.ios !== "([^"]*)"/g)].map((m) => m[1]);
  assert.ok(picked.length >= 4, "capture.mjs picks an #ios answer");
  assert.ok(expected.length >= 2, "capture.mjs checks the posted ios value");
  for (const v of [...picked, ...expected]) {
    assert.ok(values.has(v), `capture.mjs uses "${v}", not an #ios option value`);
  }
  assert.deepEqual(expected, ["yes-some", "yes-all"]);
  assert.doesNotMatch(capture, /Mostly iOS|No \/ mixed|Yes — we use iPhones/);
});
