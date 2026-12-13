// Issue #64: the form warms the waitlist API with one fire-and-forget OPTIONS
// request on the first focus or input in the email field, once per page load,
// and never with a POST. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = readFileSync(join(ROOT, "waitlist.js"), "utf8");

function field(value = "") {
  const listeners = {};
  return {
    value,
    listeners,
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    setAttribute() {},
    removeAttribute() {},
    fire(type) { for (const fn of listeners[type] || []) fn({ type, preventDefault() {} }); },
  };
}

function load({ fetchImpl } = {}) {
  const calls = [];
  const email = field();
  const form = field();
  Object.assign(form, {
    name: field("Sam"),
    email,
    household: { value: "2", options: [{ value: "2", disabled: false }] },
    ios: { value: "yes-all", options: [{ value: "yes-all", disabled: false }] },
    querySelector: () => ({ textContent: "Join", disabled: false }),
  });
  const status = { className: "", textContent: "" };
  const fetch = (url, opts = {}) => {
    calls.push({ url, method: (opts.method || "GET").toUpperCase(), opts });
    if (fetchImpl) return fetchImpl(url, opts);
    return new Promise(() => {});
  };
  const ctx = {
    document: { getElementById: (id) => (id === "waitlist-form" ? form : id === "waitlist-status" ? status : null) },
    window: { location: { search: "" }, sessionStorage: { getItem: () => null, setItem() {} } },
    URLSearchParams,
    AbortController,
    setTimeout: () => 0,
    clearTimeout() {},
    fetch,
    JSON,
    Object,
    String,
    Promise,
  };
  vm.runInNewContext(script, ctx);
  return { calls, email, form };
}

test("nothing is sent before the email field is touched", () => {
  const { calls } = load();
  assert.equal(calls.length, 0);
});

test("first focus on email sends one OPTIONS to the waitlist endpoint", () => {
  const { calls, email } = load();
  email.fire("focus");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.pland.ai/waitlist");
  assert.equal(calls[0].method, "OPTIONS");
  assert.equal(calls[0].opts.mode, "cors");
  assert.equal(calls[0].opts.body, undefined);
});

test("first input (no focus event) also warms", () => {
  const { calls, email } = load();
  email.fire("input");
  assert.deepEqual(calls.map((c) => c.method), ["OPTIONS"]);
});

test("warming happens once per page load", () => {
  const { calls, email } = load();
  email.fire("focus");
  email.fire("input");
  email.fire("input");
  email.fire("focus");
  assert.equal(calls.length, 1);
});

test("a failing warm-up is swallowed and the submit still posts", async () => {
  let unhandled = 0;
  const onUnhandled = () => { unhandled++; };
  process.on("unhandledRejection", onUnhandled);
  const { calls, email, form } = load({
    fetchImpl: (url, opts) => (opts.method === "OPTIONS" ? Promise.reject(new Error("offline")) : new Promise(() => {})),
  });
  email.fire("focus");
  email.value = "sam@example.com";
  form.fire("submit");
  await new Promise((r) => setImmediate(r));
  process.off("unhandledRejection", onUnhandled);
  assert.equal(unhandled, 0);
  assert.deepEqual(calls.map((c) => c.method), ["OPTIONS", "POST"]);
});

test("the warm-up never uses a POST", () => {
  const warm = script.match(/function warm\(\)[\s\S]*?\n  \}/);
  assert.ok(warm, "waitlist.js has a warm() function");
  assert.doesNotMatch(warm[0], /POST/);
});
