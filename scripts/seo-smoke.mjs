import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const dir = new URL('../dist/', import.meta.url).pathname;
const walk = async (path) => {
  const entries = await readdir(path, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = join(path, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  }));
  return nested.flat();
};
const files = await walk(dir);
const htmlFiles = files.filter((file) => file.endsWith('.html'));
assert.ok(htmlFiles.length > 0, 'No generated HTML pages found in dist/.');

const canonicalOwners = new Map();
const indexedPages = [];
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const page = relative(dir, file);
  const robots = html.match(/<meta\b[^>]*name=["']robots["'][^>]*content=["']([^"']+)["'][^>]*>/i)?.[1] ?? '';
  const isIndexable = /(?:^|,)\s*index\b/i.test(robots);
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)?.[1];
  const lang = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)?.[1];
  assert.ok(title, page + ': missing title');
  assert.ok(description?.trim(), page + ': missing meta description');
  assert.ok(['fa', 'en'].includes(lang), page + ': invalid or missing html lang');

  for (const img of html.matchAll(/<img\b[^>]*>/gi)) {
    assert.match(img[0], /\balt\s*=/i, page + ': image is missing alt attribute');
  }

  if (!isIndexable) continue;
  indexedPages.push(page);
  assert.equal((html.match(/<h1\b/gi) ?? []).length, 1, page + ': expected exactly one H1');
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)?.[1];
  assert.ok(canonical && /^https:\/\//i.test(canonical), page + ': missing absolute HTTPS canonical');
  const canonicalUrl = new URL(canonical);
  assert.ok(!canonicalUrl.search && !canonicalUrl.hash, page + ': canonical contains query or fragment');
  assert.ok(!canonicalOwners.has(canonical), page + ': duplicate canonical shared with ' + canonicalOwners.get(canonical));
  canonicalOwners.set(canonical, page);

  for (const language of ['fa', 'en', 'x-default']) {
    const pattern = new RegExp('<link\\b(?=[^>]*rel=["\\']alternate["\\'])(?=[^>]*hreflang=["\\']' + language + '["\\'])', 'i');
    assert.match(html, pattern, page + ': missing hreflang=' + language);
  }
  assert.match(html, /property=["']og:title["']/i, page + ': missing Open Graph title');
  assert.match(html, /name=["']twitter:card["']/i, page + ': missing Twitter card');

  const jsonLd = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(jsonLd.length > 0, page + ': missing JSON-LD');
  for (const match of jsonLd) {
    const parsed = JSON.parse(match[1]);
    assert.equal(parsed['@context'], 'https://schema.org', page + ': invalid JSON-LD context');
    assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length > 0, page + ': empty JSON-LD graph');
  }
}

assert.ok(indexedPages.length > 0, 'No indexable pages found.');
const sitemap = await readFile(join(dir, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /<urlset\b/i, 'Missing or invalid sitemap.xml root');
assert.match(sitemap, /hreflang="fa"/, 'Sitemap is missing Persian alternates');
assert.match(sitemap, /hreflang="en"/, 'Sitemap is missing English alternates');
assert.doesNotMatch(sitemap, /\/(?:favorites|backstage|404)\//, 'Noindex or error pages must not appear in sitemap');

const robots = await readFile(join(dir, 'robots.txt'), 'utf8');
assert.match(robots, /^User-agent:\s*\*/m, 'robots.txt is missing the wildcard user-agent');
assert.match(robots, /^Allow:\s*\//m, 'robots.txt must allow crawling of public pages');
assert.match(robots, /^Sitemap:\s*https:\/\//m, 'robots.txt is missing an absolute HTTPS sitemap URL');

console.log('SEO smoke test passed: ' + indexedPages.length + ' indexable HTML pages, unique canonical URLs, metadata, hreflang, JSON-LD, image alt attributes, sitemap and robots.txt.');
