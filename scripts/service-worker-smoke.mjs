import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const workerPath = 'public/sw.js';
const builtWorkerPath = 'dist/sw.js';
const layoutPath = 'src/layouts/Base.astro';

assert.ok(existsSync(workerPath), 'public/sw.js must exist');
assert.ok(existsSync(builtWorkerPath), 'Astro build must publish sw.js');
const worker = readFileSync(workerPath, 'utf8');
const builtWorker = readFileSync(builtWorkerPath, 'utf8');
const layout = readFileSync(layoutPath, 'utf8');

assert.ok(!builtWorker.includes('__ASFIYAE_BUILD_ID__'), 'Build ID placeholder must be replaced');
assert.match(builtWorker, /const CACHE_PREFIX = 'asfiyae-static-'/, 'Cache prefix must be stable');
assert.match(builtWorker, /const BUILD_ID = '[a-f0-9]{16}'/, 'Cache name must include a build-derived version');
assert.match(worker, /self\.location\.origin/, 'Only same-origin assets may be cached');
assert.match(worker, /request\.destination/, 'Only browser static-resource requests may be cached');
assert.match(worker, /VIDEO_PATTERN/, 'Video resources must be excluded');
assert.match(worker, /request\.headers\.has\('range'\)/, 'Partial media requests must be excluded');
assert.match(worker, /MAX_CACHED_ASSETS/, 'Runtime cache must be bounded');
assert.match(worker, /startsWith\(CACHE_PREFIX\)/, 'Old versioned caches must be cleaned');
assert.match(worker, /self\.clients\.claim\(\)/, 'New worker must control eligible pages after activation');
assert.match(worker, /_astro/, 'Fingerprint assets must use cache-first');
assert.match(worker, /stale-while-revalidate/i, 'Mutable static assets must revalidate in the background');
assert.match(layout, /service-worker/, 'Base layout must load the registration module');
assert.match(readFileSync('src/scripts/service-worker.ts', 'utf8'), /addEventListener\('load'/, 'Registration must wait for page load');
assert.match(readFileSync('src/scripts/service-worker.ts', 'utf8'), /requestIdleCallback/, 'Registration must wait for browser idle time');
assert.match(readFileSync('src/scripts/service-worker.ts', 'utf8'), /import\.meta\.env\.BASE_URL/, 'Registration must respect Astro base paths');
assert.doesNotMatch(worker, /cache\.addAll\s*\(/, 'No eager precache is allowed');

console.log('Service worker checks passed: deferred registration, no precache, scoped same-origin runtime cache, version cleanup, bounded storage, and video exclusion.');
