import test from "node:test";
import assert from "node:assert/strict";
import { base32Encode, base32Decode, totpAt, verifyTotp, passwordHash, verifyPasswordHash } from "../src/security-crypto.js";

test("Base32 round-trips arbitrary byte sequences", () => {
  for (const bytes of [new Uint8Array([0]), new Uint8Array([1,2,3]), crypto.getRandomValues(new Uint8Array(20))]) {
    assert.deepEqual(base32Decode(base32Encode(bytes)), bytes);
  }
});

test("TOTP matches RFC 6238 SHA-1 test vector and accepts a valid time step", async () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(await totpAt(secret, 1), "287082");
  assert.equal(await verifyTotp(secret, "287082", 59000), 1);
  assert.equal(await verifyTotp(secret, "000000", 59000), null);
});

test("PBKDF2 hash verifies only the original password", async () => {
  const encoded = await passwordHash("correct horse battery staple");
  assert.match(encoded, /^pbkdf2-sha256\\$310000\\$/);
  assert.equal(await verifyPasswordHash("correct horse battery staple", encoded), true);
  assert.equal(await verifyPasswordHash("wrong password", encoded), false);
  assert.equal(await verifyPasswordHash("correct horse battery staple", encoded + "tampered"), false);
});

test("Malformed TOTP secrets and password hashes are rejected", async () => {
  assert.throws(() => base32Decode("not-valid!"));
  assert.equal(await verifyPasswordHash("anything", "plain-text-password"), false);
});
