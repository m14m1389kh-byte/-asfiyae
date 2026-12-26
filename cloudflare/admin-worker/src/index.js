const API = "https://api.github.com";
const COOKIE = "asfiyae_admin";
const SESSION_SECONDS = 8 * 60 * 60;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
const attempts = new Map();

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, headers || {}) });
}
function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64(s) {
  return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function sessionToken(env) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now()/1000) + SESSION_SECONDS, nonce: crypto.randomUUID() })));
  return payload + "." + await sign(payload, env.SESSION_SECRET);
}
async function validSession(request, env) {
  if (!env.SESSION_SECRET) return false;
  const authorization = request.headers.get("authorization") || "";
  const bearer = authorization.match(/^Bearer ([A-Za-z0-9._-]+)$/);
  if (!bearer) return false;
  const token = bearer[1].split(".");
  if (token.length !== 2 || !equal(await sign(token[0], env.SESSION_SECRET), token[1])) return false;
  try { return JSON.parse(new TextDecoder().decode(fromB64(token[0]))).exp > Math.floor(Date.now()/1000); } catch { return false; }
}
function isAparatVideoUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || !(url.hostname === "aparat.com" || url.hostname.endsWith(".aparat.com"))) return false;
    return /^\/v\/[A-Za-z0-9]+(?:\/.*)?$/.test(url.pathname) ||
      /^\/video\/video\/embed\/videohash\/[A-Za-z0-9]+(?:\/.*)?$/.test(url.pathname);
  } catch { return false; }
}
function allowedOrigin(request, env) {
  const origin = request.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : "";
}
function corsHeaders(origin) {
  return { "access-control-allow-origin": origin, "access-control-allow-credentials": "true", "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS", "access-control-allow-headers": "content-type, authorization", "vary": "Origin" };
}
function cookie(value, maxAge) {
  return COOKIE + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge;
}
function equal(a, b) {
  const x = new TextEncoder().encode(a || ""), y = new TextEncoder().encode(b || "");
  let diff = x.length ^ y.length;
  for (let i=0;i<Math.max(x.length,y.length);i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
function githubHeaders(env) {
  return { "authorization": "Bearer " + env.GITHUB_TOKEN, "accept": "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "asfiyae-admin" };
}
function repoPath(env, path) {
  return API + "/repos/" + env.GITHUB_OWNER + "/" + env.GITHUB_REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(env.GITHUB_BRANCH || "main");
}
async function readProjects(env) {
  const r = await fetch(repoPath(env, "data/projects.json"), { headers: githubHeaders(env) });
  if (!r.ok) throw new Error("github_read_" + r.status);
  const item = await r.json();
  const raw = atob((item.content || "").replace(/\n/g, ""));
  const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
  return { projects: JSON.parse(new TextDecoder().decode(bytes)), sha: item.sha };
}
async function writeFile(env, path, content, message, sha) {
  const url = API + "/repos/" + env.GITHUB_OWNER + "/" + env.GITHUB_REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/");
  const body = { message, content, branch: env.GITHUB_BRANCH || "main" };
  if (sha) body.sha = sha;
  const r = await fetch(url, { method: "PUT", headers: Object.assign(githubHeaders(env), { "content-type": "application/json" }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error("github_write_" + r.status);
  return r.json();
}
function cleanProjects(value) {
  if (!Array.isArray(value) || value.length > 500) throw new Error("invalid_projects");
  const slugs = new Set();
  return value.map(p => {
    if (!p || typeof p !== "object") throw new Error("invalid_project");
    const slug = String(p.slug || p.id || "").toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(slug) || slugs.has(slug)) throw new Error("invalid_slug");
    slugs.add(slug);
    if (!["video","ai-video","poster"].includes(p.category)) throw new Error("invalid_category");
    if (p.category !== "poster" && !["vertical","horizontal"].includes(p.orientation)) throw new Error("invalid_orientation");
    const title = { fa: String(p.title?.fa || "").slice(0,160), en: String(p.title?.en || "").slice(0,160) };
    const description = { fa: String(p.description?.fa || "").slice(0,2000), en: String(p.description?.en || "").slice(0,2000) };
    if (!title.fa) throw new Error("title_required");
    if (p.category === "poster" && !/^media\\/portfolio\\/[a-z0-9-]+\\.(?:jpg|jpeg|png|webp|gif|avif)$/.test(p.cover || "")) throw new Error("poster_image_required");
    if (p.cover && !/^media\\/portfolio\\/[a-z0-9-]+\\.(?:jpg|jpeg|png|webp|gif|avif)$/.test(p.cover)) throw new Error("invalid_media_path");
    if (p.category !== "poster" && !isAparatVideoUrl(p.videoUrl)) throw new Error("valid_aparat_url_required");
    const out = { id: slug, slug, category: p.category, title, description };
    if (p.orientation) out.orientation = p.orientation;
    if (p.cover) out.cover = p.cover;
    if (p.category !== "poster") out.videoUrl = p.videoUrl;
    return out;
  });
}
async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (request.method === "OPTIONS") {
    const origin = allowedOrigin(request, env);
    return origin ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
  }
  const origin = allowedOrigin(request, env);
  if (!origin) return json({ error: "origin_not_allowed" }, 403);
  const headers = corsHeaders(origin);
  if (path === "/api/health" && request.method === "GET") return json({ ok: true }, 200, headers);
  if (path === "/api/login" && request.method === "POST") {
    if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD || !env.SESSION_SECRET || !env.GITHUB_TOKEN) return json({ error: "admin_not_configured" }, 503, headers);
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const now = Date.now(), state = attempts.get(ip) || { count: 0, until: 0 };
    if (state.until > now) return json({ error: "too_many_attempts" }, 429, headers);
    let data;
    try { data = await request.json(); } catch { return json({ error: "invalid_request" }, 400, headers); }
    const ok = equal(data.username, env.ADMIN_USERNAME) && equal(data.password, env.ADMIN_PASSWORD);
    if (!ok) {
      state.count++;
      if (state.count >= 5) { state.until = now + 10 * 60 * 1000; state.count = 0; }
      attempts.set(ip, state);
      return json({ error: "invalid_credentials" }, 401, headers);
    }
    attempts.delete(ip);
    return json({ ok: true, token: await sessionToken(env) }, 200, headers);
  }
  if (path === "/api/session" && request.method === "GET") return json({ authenticated: await validSession(request, env) }, 200, headers);
  if (path === "/api/logout" && request.method === "POST") return json({ ok: true }, 200, headers);
  if (!(await validSession(request, env))) return json({ error: "unauthorized" }, 401, headers);
  try {
    if (path === "/api/projects" && request.method === "GET") {
      const data = await readProjects(env);
      return json(data.projects, 200, headers);
    }
    if (path === "/api/projects" && request.method === "PUT") {
      const data = await request.json();
      const projects = cleanProjects(data.projects);
      const current = await readProjects(env);
      await writeFile(env, "data/projects.json", btoa(unescape(encodeURIComponent(JSON.stringify(projects, null, 2) + "\n"))), "Update portfolio projects from admin", current.sha);
      return json({ ok: true, count: projects.length }, 200, headers);
    }
    if (path === "/api/upload" && request.method === "POST") {
      const form = await request.formData();
      const file = form.get("file");
      const slug = String(form.get("slug") || "").toLowerCase();
      if (!(file instanceof File) || !IMAGE_TYPES[file.type] || file.size < 16 || file.size > MAX_IMAGE_BYTES || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(slug)) return json({ error: "invalid_image_upload" }, 400, headers);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const ascii = (start, end) => String.fromCharCode(...bytes.slice(start, end));
      const valid = file.type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        : file.type === "image/png" ? ascii(0, 8) === String.fromCharCode(137, 80, 78, 71, 13, 10, 26, 10)
        : file.type === "image/webp" ? ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
        : file.type === "image/gif" ? ["GIF87a", "GIF89a"].includes(ascii(0, 6))
        : file.type === "image/avif" ? ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))
        : false;
      if (!valid) return json({ error: "invalid_image_file" }, 400, headers);
      let binary = "";
      for (let i=0;i<bytes.length;i+=0x8000) binary += String.fromCharCode(...bytes.subarray(i, i+0x8000));
      const content = btoa(binary);
      const extension = IMAGE_TYPES[file.type];
      const pathName = "public/media/portfolio/" + slug + "." + extension;
      let sha;
      const check = await fetch(repoPath(env, pathName), { headers: githubHeaders(env) });
      if (check.ok) sha = (await check.json()).sha;
      else if (check.status !== 404) throw new Error("github_read_" + check.status);
      await writeFile(env, pathName, content, "Upload portfolio image " + slug, sha);
      return json({ path: "media/portfolio/" + slug + "." + extension }, 200, headers);
    }
    if (path === "/api/media" && request.method === "DELETE") {
      const mediaPath = url.searchParams.get("path") || "";
      if (!/^media\\/portfolio\\/[a-z0-9-]+\\.(?:jpg|jpeg|png|webp|gif|avif)$/.test(mediaPath)) return json({ error: "invalid_media_path" }, 400, headers);
      const check = await fetch(repoPath(env, "public/" + mediaPath), { headers: githubHeaders(env) });
      if (check.status === 404) return json({ ok: true }, 200, headers);
      if (!check.ok) throw new Error("github_read_" + check.status);
      const item = await check.json();
      const del = await fetch(API + "/repos/" + env.GITHUB_OWNER + "/" + env.GITHUB_REPO + "/contents/" + ("public/" + mediaPath).split("/").map(encodeURIComponent).join("/"), {
        method: "DELETE", headers: Object.assign(githubHeaders(env), { "content-type": "application/json" }),
        body: JSON.stringify({ message: "Delete portfolio image", sha: item.sha, branch: env.GITHUB_BRANCH || "main" })
      });
      if (!del.ok) throw new Error("github_delete_" + del.status);
      return json({ ok: true }, 200, headers);
    }
    return json({ error: "not_found" }, 404, headers);
  } catch (e) {
    const message = String(e && e.message || "");
    const status = message === "invalid_projects" || message.startsWith("invalid_") || message === "title_required" || message === "poster_image_required" || message === "valid_aparat_url_required" ? 400 : 502;
    return json({ error: status === 400 ? message : "github_operation_failed" }, status, headers);
  }
}
export default { async fetch(request, env) { return handle(request, env); } };
