// Issue #62: the site leads with the person (closed loops, the three dials,
// whole-health alignment), not the household. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  assert.ok(m, name);
  return m[1];
};

const HOUSEHOLD_LEADS = [
  /One plan for the whole household/,
  /your household's week/,
  /whole household's week/,
  /A week for the whole household/,
  /A household has to live with all three/,
  /The goal is a household where/,
  /Tell us about the household/,
  /small number of households/,
  /a household's if you share one/,
  /family planner app/,
];

test("no page leads with the household angle (#62)", () => {
  for (const rel of ["index.html", "why/index.html", "privacy/index.html"]) {
    const html = read(rel);
    for (const re of HOUSEHOLD_LEADS) assert.doesNotMatch(html, re, `${rel}: ${re}`);
  }
});

test("homepage descriptions call Pland a personal agent and name the closed loop (#62)", () => {
  const html = read("index.html");
  const descs = [
    meta(html, "name", "description"),
    meta(html, "property", "og:description"),
    meta(html, "name", "twitter:description"),
  ];
  for (const d of descs) {
    assert.doesNotMatch(d, /household/i);
    assert.match(d, /personal agent/);
    assert.match(d, /physical, mental and financial health/);
    assert.match(d, /reads those dials again/);
  }
});

test("hero leads with whole-health alignment and closed loops; tagline unchanged (#62)", () => {
  const html = read("index.html");
  const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('id="money"'));
  assert.doesNotMatch(hero, /household.s week|whole household/);
  assert.match(hero, /<p class="eyebrow">A personal agent with one goal: your whole health<\/p>/);
  assert.match(hero, /<h1>Healthier, Wealthier, Happier\.<\/h1>/);
  assert.match(hero, /closed loops/);
});

test("/why/ closes the loop: reads the dials again after the plan (#62)", () => {
  const html = read("why/index.html");
  assert.match(html, /Pland is a personal agent, and its loop is closed/);
});
