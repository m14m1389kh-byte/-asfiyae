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

const hashes = new Set();
const inlineHandlerPattern = /\son[a-z]+\s*=/i;
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  const markup = html.replace(scriptPattern, "").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");
  if (inlineHandlerPattern.test(markup)) {
    throw new Error("Inline event handler found in " + path.relative(root, file) + "; use addEventListener instead.");
  }
  for (const match of html.matchAll(scriptPattern)) {
    if (/\bsrc\s*=/i.test(match[1])) continue;
    const digest = createHash("sha256").update(match[2], "utf8").digest("base64");
    hashes.add("'sha256-" + digest + "'");
  }
}

const headersPath = path.join(root, "_headers");
let headers = await readFile(headersPath, "utf8");
const hashSources = [...hashes].sort().join(" ");
let updatedRules = 0;
headers = headers.replace(/script-src\s+([^;]+);/g, (_whole, sourceList) => {
  const sources = sourceList.split(/\s+/).filter(source => source && source !== "'unsafe-inline'" && !source.startsWith("'sha256-"));
  const replacement = ["script-src", ...sources, hashSources, "script-src-attr 'none'"].filter(Boolean).join(" ");
  updatedRules++;
  return replacement + ";";
});
if (!updatedRules) throw new Error("No script-src directive found in dist/_headers");
if (headers.includes("script-src 'self' 'unsafe-inline'")) throw new Error("Failed to remove unsafe-inline from script-src");
if (headers.length > 12000) throw new Error("Generated _headers exceeds the 12 KB safety budget");
await writeFile(headersPath, headers, "utf8");
console.log("Generated hash-based script CSP for " + htmlFiles.length + " HTML pages; " + hashes.size + " inline script hashes across " + updatedRules + " header rules.");
