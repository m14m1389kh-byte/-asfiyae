import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAdminEmail, sendAdminOtp } from "../src/email-otp.js";

test("normalizes and validates administrator email addresses", () => {
  assert.equal(normalizeAdminEmail("  Admin@Example.com "), "admin@example.com");
  assert.equal(normalizeAdminEmail("not-an-email"), "");
  assert.equal(normalizeAdminEmail("x@"), "");
  assert.equal(normalizeAdminEmail("a".repeat(250) + "@example.com"), "");
});

test("sends OTP through Gmail API using the least-privilege send endpoint", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes("oauth2.googleapis.com/token")) {
      return new Response(JSON.stringify({ access_token: "access-token" }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: "message-id" }), { status: 200 });
  };
  try {
    await sendAdminOtp({
      GMAIL_CLIENT_ID: "client-id",
      GMAIL_CLIENT_SECRET: "client-secret",
      GMAIL_REFRESH_TOKEN: "refresh-token",
      GMAIL_SENDER: "sender@example.com"
    }, "admin@example.com", "123456");
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://oauth2.googleapis.com/token");
    assert.equal(calls[1].url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(calls[1].options.method, "POST");
    const payload = JSON.parse(calls[1].options.body);
    assert.ok(payload.raw);
    assert.match(calls[1].options.headers.authorization, /^Bearer /);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("does not attempt delivery without complete Gmail OAuth secrets", async () => {
  await assert.rejects(
    () => sendAdminOtp({}, "admin@example.com", "123456"),
    /email_delivery_not_configured/
  );
});
