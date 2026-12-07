// Issue #53: link previews show the og-v3.png card, whose subhead says "agent".
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ALT = "Pland. Healthier, Wealthier, Happier. An agent for your week, steered by financial, physical and mental health.";

for (const page of ["index.html", "why/index.html"]) {
  test(`${page} shares the agent card`, () => {
    const html = readFileSync(join(ROOT, page), "utf8");
    assert.match(html, /<meta property="og:image" content="https:\/\/pland\.ai\/og-v3\.png" \/>/);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/pland\.ai\/og-v3\.png" \/>/);
    assert.ok(html.includes(`<meta property="og:image:alt" content="${ALT}" />`));
    assert.ok(html.includes(`<meta name="twitter:image:alt" content="${ALT}" />`));
  });
}

test("the old cards stay for links already shared", () => {
  assert.ok(existsSync(join(ROOT, "og-v2.png")));
  assert.ok(existsSync(join(ROOT, "og.png")));
});
