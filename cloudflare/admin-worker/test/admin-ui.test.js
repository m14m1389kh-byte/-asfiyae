import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const root = new URL("../../../", import.meta.url);
const adminHtml = readFileSync(new URL("public/admin/index.html", root), "utf8");
const cspGenerator = readFileSync(new URL("scripts/generate-csp.mjs", root), "utf8");

test("admin inline JavaScript parses without executing browser code", () => {
  const scripts = [...adminHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0, "admin inline script should exist");
  assert.doesNotThrow(() => new Script(scripts.at(-1)[1], { filename: "public/admin/index.html" }));
});

test("GitHub Pages admin policy is generated as a restrictive CSP meta tag", () => {
  assert.match(cspGenerator, /script-src-attr 'none'/);
  assert.match(cspGenerator, /frame-src 'none'/);
  assert.match(cspGenerator, /connect-src 'self' https:\/\/asfiyae-admin-api\.m14m1389kh\.workers\.dev/);
  assert.match(cspGenerator, /Cache-Control.*no-store, no-cache, must-revalidate/);
  assert.match(cspGenerator, /meta CSP cannot enforce frame-ancestors or HTTP response headers/);
  assert.match(adminHtml, /window\.top !== window\.self/, "admin page should include a frame-busting fallback");
});
