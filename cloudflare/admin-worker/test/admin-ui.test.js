import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const root = new URL("../../../", import.meta.url);
const adminHtml = readFileSync(new URL("public/admin/index.html", root), "utf8");
const headers = readFileSync(new URL("public/_headers", root), "utf8");

test("admin inline JavaScript parses without executing browser code", () => {
  const scripts = [...adminHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0, "admin inline script should exist");
  assert.doesNotThrow(() => new Script(scripts.at(-1)[1], { filename: "public/admin/index.html" }));
});

test("Cloudflare Pages headers include baseline browser protections", () => {
  assert.match(headers, /Strict-Transport-Security:/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /\/admin\/\*/);
  assert.match(headers, /Cache-Control: no-store/);
});
