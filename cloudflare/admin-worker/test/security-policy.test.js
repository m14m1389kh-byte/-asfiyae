import test from "node:test";
import assert from "node:assert/strict";
import { BLOCK_DURATION_MS, getBlockUntil, getDurationUntil, isBlockActive, isPermanentBlock } from "../src/security-policy.js";

test("automatic lockouts expire one day after their original timestamp", () => {
  const blockedAt = "2026-12-26T10:00:00.000Z";
  const until = getBlockUntil(blockedAt);
  assert.equal(until, Date.parse(blockedAt) + 24 * 60 * 60 * 1000);
  assert.equal(isBlockActive(until, Date.parse(blockedAt) + BLOCK_DURATION_MS - 1), true);
  assert.equal(isBlockActive(until, Date.parse(blockedAt) + BLOCK_DURATION_MS), false);
});

test("invalid timestamps and expired or malformed lockouts are inactive", () => {
  assert.equal(getBlockUntil("not-a-date"), 0);
  assert.equal(isBlockActive(0, 1000), false);
  assert.equal(isBlockActive("invalid", 1000), false);
});

test("admin durations support one day, week, month, year and forever", () => {
  const now = 1_800_000_000_000;
  assert.equal(getDurationUntil("1d", now), now + 24 * 60 * 60 * 1000);
  assert.equal(getDurationUntil("1w", now), now + 7 * 24 * 60 * 60 * 1000);
  assert.equal(getDurationUntil("1m", now), now + 30 * 24 * 60 * 60 * 1000);
  assert.equal(getDurationUntil("1y", now), now + 365 * 24 * 60 * 60 * 1000);
  assert.equal(getDurationUntil("forever", now), Number.MAX_SAFE_INTEGER);
  assert.equal(isPermanentBlock(getDurationUntil("forever", now)), true);
  assert.equal(getDurationUntil("unknown", now), null);
});
