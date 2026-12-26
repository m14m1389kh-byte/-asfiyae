import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("dist");
const htmlFiles = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.endsWith(".html")) htmlFiles.push(full);
  }
}
await walk(root);

const inlineHandlerPattern = /\\son[a-z]+\\s*=/i;
const escapeAttribute = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
let totalHashes = 0;

for (const file of htmlFiles) {
  const relativePath = path.relative(root, file).split(path.sep).join("/");
  const isAdmin = relativePath.startsWith("admin/");
  let html = await readFile(file, "utf8");
  const scriptPattern = /<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi;
  const markup = html.replace(scriptPattern, "").replace(/<style\\b[^>]*>[\\s\\S]*?<\\/style\\s*>/gi, "");
  if (inlineHandlerPattern.test(markup)) {
    throw new Error("Inline event handler found in " + relativePath + "; use addEventListener instead.");
  }

  const hashes = new Set();
  for (const match of html.matchAll(scriptPattern)) {
    if (/\\bsrc\\s*=/i.test(match[1])) continue;
    const digest = createHash("sha256").update(match[2], "utf8").digest("base64");
    hashes.add("'sha256-" + digest + "'");
  }
  totalHashes += hashes.size;

  const sources = [...hashes].sort().join(" ");
  const policy = isAdmin
    ? [
        "default-src 'self'",
        "script-src 'self' " + sources,
        "script-src-attr 'none'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://asfiyae-admin-api.m14m1389kh.workers.dev",
        "frame-src 'none'",
        "media-src 'self' blob:",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests"
      ].join("; ")
    : [
        "default-src 'self'",
        "script-src 'self' https://www.googletagmanager.com " + sources,
        "script-src-attr 'none'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://www.google-analytics.com",
        "font-src 'self' data:",
        "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com",
        "frame-src https://www.aparat.com",
        "media-src 'self' blob: https://www.aparat.com",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests"
      ].join("; ");

  html = html.replace(/<meta\\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/gi, "");
  const meta = '<meta http-equiv="Content-Security-Policy" content="' + escapeAttribute(policy) + '">';
  const adminCacheMeta = isAdmin
    ? '<meta http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate"><meta http-equiv="Pragma" content="no-cache"><meta http-equiv="Expires" content="0">'
    : "";
  if (!/<head\\b[^>]*>/i.test(html)) throw new Error("Missing head element in " + relativePath);
  html = html.replace(/<head\\b[^>]*>/i, head => head + meta + adminCacheMeta);
  await writeFile(file, html, "utf8");
}

console.log("Generated GitHub Pages CSP meta policies for " + htmlFiles.length + " HTML pages; " + totalHashes + " inline script hashes. Note: meta CSP cannot enforce frame-ancestors or HTTP response headers.");
