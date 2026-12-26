import assert from "node:assert/strict";
const site = (process.env.ASFIYAE_SITE_URL || "https://m14m1389kh-byte.github.io/q7n4-vx29-kp").replace(/\/+$/, "");
const siteOrigin = new URL(site).origin;
const api = (process.env.ASFIYAE_ADMIN_API_URL || "https://asfiyae-admin-api.m14m1389kh.workers.dev").replace(/\/+$/, "");
async function get(url, options = {}) { return fetch(url, options); }
function header(response, name) { return response.headers.get(name) || ""; }
function metaContent(html, name) {
  const marker = 'http-equiv="' + name.toLowerCase() + '"';
  const lower = html.toLowerCase();
  const markerIndex = lower.indexOf(marker);
  if (markerIndex < 0) return "";
  const start = lower.lastIndexOf("<meta", markerIndex);
  const end = lower.indexOf(">", markerIndex);
  if (start < 0 || end < 0) return "";
  const match = html.slice(start, end + 1).match(/\bcontent="([^"]*)"/i);
  return match?.[1]?.replaceAll("&quot;", '"').replaceAll("&amp;", "&") || "";
}
async function waitForGithubPages() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await get(site + "/");
    const html = await response.text();
    const policy = metaContent(html, "Content-Security-Policy");
    if (response.status === 200 && policy.includes("script-src-attr 'none'") && policy.includes("https://asfiyae-admin-api.m14m1389kh.workers.dev") && !/script-src[^;]*'unsafe-inline'/i.test(policy)) return { response, policy };
    if (attempt === 0) console.log("Waiting for the GitHub Pages deployment to publish the CSP meta policy...");
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error("GitHub Pages did not publish the expected CSP meta policy within five minutes");
}
const { response: home, policy: homePolicy } = await waitForGithubPages();
assert.equal(home.status, 200, "GitHub Pages homepage should be live");
assert.match(homePolicy, /object-src 'none'/i);
assert.match(homePolicy, /base-uri 'self'/i);
assert.match(homePolicy, /script-src-attr 'none'/i);
assert.doesNotMatch(homePolicy, /(?:^|[\s;])https:(?:[\s;]|$)|(?:^|[\s;])wss:(?:[\s;]|$)/, "Public CSP must not use wildcard network schemes");
console.log("GitHub Pages CSP meta policy", homePolicy);
const admin = await get(site + "/admin/");
assert.equal(admin.status, 200, "Admin UI should be served");
const adminHtml = await admin.text();
const adminPolicy = metaContent(adminHtml, "Content-Security-Policy");
assert.ok(adminPolicy, "Admin CSP meta policy is missing");
assert.match(adminPolicy, /frame-src 'none'/i);
assert.match(adminPolicy, /connect-src[^;]*https:\/\/asfiyae-admin-api\.m14m1389kh\.workers\.dev/i);
assert.match(adminPolicy, /script-src-attr 'none'/i);
assert.doesNotMatch(adminPolicy, /script-src[^;]*'unsafe-inline'/i);
assert.match(adminHtml, /http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate"/i);
console.log("Admin CSP meta policy", adminPolicy);
const health = await get(api + "/api/health", { headers: { Origin: siteOrigin } });
assert.equal(health.status, 200, "Admin API health endpoint should accept the GitHub Pages origin");
console.log("Admin API security headers", { hsts: header(health, "strict-transport-security"), csp: header(health, "content-security-policy"), allowOrigin: header(health, "access-control-allow-origin"), allowCredentials: header(health, "access-control-allow-credentials") });
assert.equal((await health.json()).ok, true);
async function waitForPublicTheme() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await get(api + "/api/site/theme", { headers: { Origin: siteOrigin } });
    const body = await response.clone().text();
    if (response.status === 200) return { response, body };
    if (attempt === 0) console.log("Waiting for the Worker theme endpoint to become publicly available; current status:", response.status);
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw new Error("Worker theme endpoint did not become publicly available within five minutes");
}
const { response: theme, body: themeBody } = await waitForPublicTheme();
console.log("Published theme endpoint", { status: theme.status, body: themeBody.slice(0, 400), allowOrigin: header(theme, "access-control-allow-origin") });
const themeState = JSON.parse(themeBody);
assert.ok(themeState.theme && themeState.theme.light && themeState.theme.dark, "Theme endpoint should return both color modes");
assert.equal(header(theme, "access-control-allow-origin"), siteOrigin);
const themeWrite = await get(api + "/api/site/theme", {
  method: "PUT",
  headers: { Origin: siteOrigin, "Content-Type": "application/json" },
  body: JSON.stringify({ theme: themeState.theme })
});
assert.equal(themeWrite.status, 401, "Theme updates must require an administrator session");
const knowledge = await get(api + "/api/assistant/knowledge", { headers: { Origin: siteOrigin } });
assert.equal(knowledge.status, 200, "Published assistant knowledge should be publicly readable");
const knowledgeState = await knowledge.json();
assert.equal(typeof knowledgeState.active, "boolean");
assert.equal(typeof knowledgeState.markdown, "string");
assert.equal(header(knowledge, "access-control-allow-origin"), siteOrigin);
const knowledgeWrite = await get(api + "/api/assistant/knowledge", {
  method: "POST",
  headers: { Origin: siteOrigin, "Content-Type": "application/json" },
  body: JSON.stringify({ markdown: "## unauthorized test\\nThis must not be saved." })
});
assert.equal(knowledgeWrite.status, 401, "Knowledge replacement must require an administrator session");

assert.equal(header(health, "access-control-allow-origin"), siteOrigin);
assert.equal(header(health, "access-control-allow-credentials"), "", "Credentialed CORS must remain disabled");
assert.match(header(health, "content-security-policy"), /default-src 'none'/i);
const preflight = await get(api + "/api/health", { method: "OPTIONS", headers: { Origin: siteOrigin, "Access-Control-Request-Method": "GET" } });
assert.equal(preflight.status, 204, "Allowed-origin preflight should succeed");
assert.equal(header(preflight, "access-control-allow-origin"), siteOrigin);
assert.equal(header(preflight, "access-control-allow-credentials"), "");
const rejectedOrigin = await get(api + "/api/health", { method: "OPTIONS", headers: { Origin: "https://untrusted.invalid" } });
assert.equal(rejectedOrigin.status, 403, "Untrusted origin preflight must be rejected");
const session = await get(api + "/api/session", { headers: { Origin: siteOrigin } });
assert.equal(session.status, 200);
assert.equal((await session.json()).authenticated, false);
const protectedRoute = await get(api + "/api/security/blocked", { headers: { Origin: siteOrigin } });
assert.equal(protectedRoute.status, 401, "Blocked-IP listing must require administrator authentication");
const wrongContentType = await get(api + "/api/login", { method: "POST", headers: { Origin: siteOrigin, "Content-Type": "text/plain" }, body: "not-json" });
assert.equal(wrongContentType.status, 415, "Login must reject unsupported content types");
const oversized = await get(api + "/api/login", { method: "POST", headers: { Origin: siteOrigin, "Content-Type": "application/json" }, body: JSON.stringify({ username: "probe", password: "x".repeat(9000) }) });
assert.equal(oversized.status, 413, "Login must enforce a streamed request-size limit");
console.log("Security smoke tests passed: GitHub Pages CSP, Worker CORS, auth boundaries and request limits.");
