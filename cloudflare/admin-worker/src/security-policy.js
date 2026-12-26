export const BLOCK_DURATION_MS = 24 * 60 * 60 * 1000;
export const BLOCK_DURATIONS = Object.freeze({
  "1d": 24 * 60 * 60 * 1000,
  "1w": 7 * 24 * 60 * 60 * 1000,
  "1m": 30 * 24 * 60 * 60 * 1000,
  "1y": 365 * 24 * 60 * 60 * 1000,
  forever: Number.MAX_SAFE_INTEGER
});

export function getBlockUntil(blockedAt) {
  const timestamp = typeof blockedAt === "number" ? blockedAt : Date.parse(String(blockedAt || ""));
  return Number.isFinite(timestamp) ? timestamp + BLOCK_DURATION_MS : 0;
}

export function getDurationUntil(duration, now = Date.now()) {
  const length = BLOCK_DURATIONS[duration];
  if (!Number.isSafeInteger(length) || length <= 0) return null;
  return duration === "forever" ? Number.MAX_SAFE_INTEGER : now + length;
}

export function isBlockActive(until, now = Date.now()) {
  const timestamp = Number(until);
  return Number.isFinite(timestamp) && timestamp > now;
}

export function isPermanentBlock(until) {
  return Number(until) >= Number.MAX_SAFE_INTEGER;
}