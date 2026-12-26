export const BLOCK_DURATION_MS = 15 * 60 * 1000;

export function getBlockUntil(blockedAt) {
  const timestamp = typeof blockedAt === "number" ? blockedAt : Date.parse(String(blockedAt || ""));
  return Number.isFinite(timestamp) ? timestamp + BLOCK_DURATION_MS : 0;
}

export function isBlockActive(until, now = Date.now()) {
  const timestamp = Number(until);
  return Number.isFinite(timestamp) && timestamp > now;
}
