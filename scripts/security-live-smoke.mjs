import assert from "node:assert/strict";

const site = (process.env.ASFIYAE_SITE_URL || "https://asfiyae.pages.dev").replace(/\/+$/, "");
const api = (process.env.ASFIYAE_ADMIN_API_URL || "https://asfiyae-admin-api.m14m1389kh.workers.dev").replace(/\/+$/, "");

async function get(url, options = {}) {
  return fetch(url, options);
}
function header(response, name) {
  return response.headers.get(name) || "";
}
function requireHeader(response, name, pattern) {
  const value = header(response, name);
  assert.ok(value, name + " header missing from " + response.url);
  if (pattern) assert.match(value, pattern, name + " header did not match expected policy");
}

async function waitForProductionHeaders() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await get(site + "/");
    const policy = header(response, "content-security-policy");
    if (policy.includes("script-src-attr 'none'") &&
        !/script-src[^;]*'unsafe-inline'/i.test(policy) &&
        header(response, "access-control-allow-origin") === site &&
        header(response, "cross-origin-opener-policy") === "same-origin") return response;
    if (attempt === 0) console.log("Waiting for the latest Cloudflare Pages security headers to reach production...");
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error("Production Pages deployment did not publish the expected CSP and CORS headers within five minutes");
}

const home = await waitForProductionHeaders();
assert.equal(home.status, 200, "Cloudflare Pages homepage should be live");
requireHeader(home, "strict-transport-security", /max-age=31536000/i);
requireHeader(home, "content-security-policy", /object-src 'none'/i);
requireHeader(home, "x-content-type-options", /nosniff/i);
requireHeader(home, "referrer-policy", /strict-origin-when-cross-origin/i);
requireHeader(home, "cross-origin-opener-policy", /same-origin/i);
assert.doesNotMatch(header(home, "content-security-policy"), /script-src[^;]*'unsafe-inline'/i, "Inline scripts must be hash-authorized");
assert.match(header(home, "content-security-policy"), /script-src-attr 'none'/i, "Inline event-handler attributes must be blocked");
assert.doesNotMatch(header(home, "content-security-policy"), /(?:^|[\s;])https:(?:[\s;]|$)|(?:^|[\s;])wss:(?:[\s;]|$)/, "Public CSP must not use wildcard network schemes");
assert.equal(header(home, "access-control-allow-origin"), site, "Public Pages must restrict CORS to the production origin");

console.log("Public Pages security headers", {
  hsts: header(home, "strict-transport-security"),
  csp: header(home, "content-security-policy"),
  cacheControl: header(home, "cache-control"),
  allowOrigin: header(home, "access-control-allow-origin")
});

const admin = await get(site + "/admin/");
assert.equal(admin.status, 200, "Admin UI should be served");
requireHeader(admin, "cache-control", /no-store/i);
requireHeader(admin, "content-security-policy", /frame-ancestors 'none'/i);
requireHeader(admin, "x-frame-options", /DENY/i);
requireHeader(admin, "cross-origin-opener-policy", /same-origin/i);
assert.doesNotMatch(header(admin, "content-security-policy"), /script-src[^;]*'unsafe-inline'/i, "Admin inline scripts must be hash-authorized");
assert.match(header(admin, "content-security-policy"), /script-src-attr 'none'/i, "Admin inline event-handler attributes must be blocked");

console.log("Admin UI security headers", {
  cacheControl: header(admin, "cache-control"),
  csp: header(admin, "content-security-policy"),
  frameOptions: header(admin, "x-frame-options"),
  allowOrigin: header(admin, "access-control-allow-origin")
});

const health = await get(api + "/api/health", { headers: { Origin: site } });
assert.equal(health.status, 200, "Admin API health endpoint should accept the Pages origin");
console.log("Admin API security headers", {
  hsts: header(health, "strict-transport-security"),
  csp: header(health, "content-security-policy"),
  allowOrigin: header(health, "access-control-allow-origin"),
  allowCredentials: header(health, "access-control-allow-credentials")
});
assert.equal((await health.json()).ok, true);
assert.equal(header(health, "access-control-allow-origin"), site);
assert.equal(header(health, "access-control-allow-credentials"), "", "Credentialed CORS must remain disabled");
requireHeader(health, "strict-transport-security", /max-age=31536000/i);
requireHeader(health, "content-security-policy", /default-src 'none'/i);

const preflight = await get(api + "/api/health", {
  method: "OPTIONS",
  headers: { Origin: site, "Access-Control-Request-Method": "GET" }
});
assert.equal(preflight.status, 204, "Allowed-origin preflight should succeed");
assert.equal(header(preflight, "access-control-allow-origin"), site);
assert.equal(header(preflight, "access-control-allow-credentials"), "");

const rejectedOrigin = await get(api + "/api/health", { method: "OPTIONS", headers: { Origin: "https://untrusted.invalid" } });
assert.equal(rejectedOrigin.status, 403, "Untrusted origin preflight must be rejected");

const session = await get(api + "/api/session", { headers: { Origin: site } });
assert.equal(session.status, 200);
assert.equal((await session.json()).authenticated, false);

const protectedRoute = await get(api + "/api/security/blocked", { headers: { Origin: site } });
assert.equal(protectedRoute.status, 401, "Blocked-IP listing must require administrator authentication");

const wrongContentType = await get(api + "/api/login", {
  method: "POST",
  headers: { Origin: site, "Content-Type": "text/plain" },
  body: "not-json"
});
assert.equal(wrongContentType.status, 415, "Login must reject unsupported content types");

const oversized = await get(api + "/api/login", {
  method: "POST",
  headers: { Origin: site, "Content-Type": "application/json" },
  body: JSON.stringify({ username: "probe", password: "x".repeat(9000) })
});
assert.equal(oversized.status, 413, "Login must enforce a streamed request-size limit");

console.log("Security smoke tests passed: Pages headers, API CORS, auth boundaries and request limits.");
