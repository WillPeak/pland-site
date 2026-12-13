// Issues #50 and #52: robots.txt and sitemap.xml for crawlers, and the @Planddotai credit.
// Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const PUBLIC_PAGES = ["index.html", "privacy/index.html", "why/index.html"];

test("sitemap.xml lists each public page once, with a lastmod date", () => {
  const xml = read("sitemap.xml");
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const locs = urls.map((u) => (u.match(/<loc>([^<]*)<\/loc>/) || [])[1]);
  assert.deepEqual(locs, ["https://pland.ai/", "https://pland.ai/privacy/", "https://pland.ai/why/"]);
  for (const u of urls) assert.match(u, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});

test("every sitemap page exists and none is protected (open/, plaid/)", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  for (const loc of locs) {
    const path = loc.replace(/^https:\/\/pland\.ai\//, "");
    assert.ok(existsSync(join(ROOT, path, "index.html")), loc);
    assert.ok(!/^(open|plaid)\//.test(path), loc);
  }
});

test("robots.txt allows every crawler and names the sitemap", () => {
  const lines = read("robots.txt").split("\n");
  assert.ok(lines.includes("User-agent: *"));
  assert.ok(lines.includes("Allow: /"));
  assert.ok(!lines.includes("Disallow: /"));
  assert.ok(lines.includes("Sitemap: https://pland.ai/sitemap.xml"));
});

test("public pages credit @Planddotai and link only the product account", () => {
  for (const rel of PUBLIC_PAGES) {
    const html = read(rel);
    assert.match(html, /<meta name="twitter:site" content="@Planddotai"/, rel);
    assert.doesNotMatch(html, /twitter:creator/, rel);
    const footer = (html.match(/<footer>([\s\S]*?)<\/footer>/) || [])[1];
    assert.ok(footer, rel);
    const links = [...footer.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(links, ["https://x.com/Planddotai"], rel);
  }
});
