import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../../../src/scripts/portfolio.ts", import.meta.url), "utf8");

test("portfolio query filters only accept allowlisted values", () => {
  assert.match(source, /groups\.some\(\(g\) => g\.dataset\.group === v\)/);
  assert.match(source, /\['vertical', 'horizontal'\]\.includes\(params\.get\('tag'\) \?\? ''\) && mode === 'works'/);
});

test("portfolio query parameters are not assigned to an HTML string sink", () => {
  assert.doesNotMatch(source, /innerHTML\s*=/);
});
