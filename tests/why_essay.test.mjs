// Issues #51 and #54: the /why/ essay page, signed Pland, and no founder byline anywhere public.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const PUBLIC_PAGES = ["index.html", "privacy/index.html", "why/index.html"];
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.pland.ai; form-action 'self' mailto: https://api.pland.ai; base-uri 'self'; object-src 'none'; frame-ancestors 'none'";

test("homepage has no founder byline (#54)", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /class="signature"/);
  assert.doesNotMatch(html, /dad of two/i);
  assert.doesNotMatch(html, /\bWill\b/);
});

test("/why/ exists with the site CSP, canonical URL and @Planddotai credit (#51)", () => {
  assert.ok(existsSync(join(ROOT, "why/index.html")));
  const html = read("why/index.html");
  assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${CSP}" />`));
  assert.match(html, /<link rel="canonical" href="https:\/\/pland\.ai\/why\/" \/>/);
  assert.match(html, /<meta name="twitter:site" content="@Planddotai" \/>/);
  assert.match(html, /<h1>Autonomy needs a compass<\/h1>/);
  assert.doesNotMatch(html, /<script/);
});

test("/why/ is signed Pland, with no founder name or personal link (#51, #54)", () => {
  const html = read("why/index.html");
  assert.match(html, /<p class="essay-sign">Pland<\/p>/);
  assert.doesNotMatch(html, /twitter:creator|linkedin|name="author"/i);
  assert.doesNotMatch(html, /\bWill\b/);
  assert.doesNotMatch(html, /founder/i);
  const external = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  for (const url of external) assert.match(url, /^https:\/\/(pland\.ai\/|x\.com\/Planddotai$)/, url);
});

test("homepage links the published /why/ page", () => {
  assert.match(read("index.html"), /<a href="\/why\/">/);
});

test("no public page carries a personal byline", () => {
  for (const rel of PUBLIC_PAGES) {
    assert.doesNotMatch(read(rel), /class="signature"|dad of two/i, rel);
  }
});
