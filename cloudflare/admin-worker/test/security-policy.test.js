import test from "node:test";
import assert from "node:assert/strict";
import { BLOCK_DURATION_MS, getBlockUntil, isBlockActive } from "../src/security-policy.js";

test("legacy lockouts expire 15 minutes after their original timestamp", () => {
  const blockedAt = "2026-12-26T10:00:00.000Z";
  const until = getBlockUntil(blockedAt);
  assert.equal(until, Date.parse(blockedAt) + 15 * 60 * 1000);
  assert.equal(isBlockActive(until, Date.parse(blockedAt) + BLOCK_DURATION_MS - 1), true);
  assert.equal(isBlockActive(until, Date.parse(blockedAt) + BLOCK_DURATION_MS), false);
});

test("invalid timestamps and expired or malformed lockouts are inactive", () => {
  assert.equal(getBlockUntil("not-a-date"), 0);
  assert.equal(isBlockActive(0, 1000), false);
  assert.equal(isBlockActive("invalid", 1000), false);
});

test("new lockout timestamps are supported as milliseconds", () => {
  const now = 1_800_000_000_000;
  assert.equal(getBlockUntil(now), now + BLOCK_DURATION_MS);
});
