import { defineConfig } from 'astro/config';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// دامنه‌ی اصلی سایت برای canonical، sitemap و Open Graph (مثلاً https://example.ir)
const { url } = JSON.parse(readFileSync(new URL('./data/site.json', import.meta.url), 'utf8'));

const serviceWorkerVersioning = {
  name: 'asfiyae-service-worker-versioning',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const outputDir = fileURLToPath(dir);
      const workerPath = join(outputDir, 'sw.js');
      if (!existsSync(workerPath)) throw new Error('Service worker was not copied to the build output.');

      const workerTemplate = readFileSync(workerPath, 'utf8');
      if (!workerTemplate.includes('__ASFIYAE_BUILD_ID__')) {
        throw new Error('Service worker build ID placeholder is missing.');
      }

      const hash = createHash('sha256');
      const visit = currentDir => {
        const entries = readdirSync(currentDir, { withFileTypes: true })
          .sort((a, b) => a.name.localeCompare(b.name));
        for (const entry of entries) {
          const filePath = join(currentDir, entry.name);
          if (entry.isDirectory()) {
            visit(filePath);
          } else if (filePath !== workerPath) {
            hash.update(relative(outputDir, filePath).replaceAll('\\', '/'));
            hash.update(readFileSync(filePath));
          }
        }
      };
      visit(outputDir);
      // Include the worker source too, so cache policy changes also invalidate the previous cache.
      hash.update(workerTemplate.replaceAll('__ASFIYAE_BUILD_ID__', ''));

      const buildId = hash.digest('hex').slice(0, 16);
      writeFileSync(workerPath, workerTemplate.replaceAll('__ASFIYAE_BUILD_ID__', buildId));
    },
  },
};

// برای GitHub Pages: BASE_PATH=/نام-مخزن/ npm run build
export default defineConfig({
  site: url || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  server: { host: true },
  vite: { server: { allowedHosts: true } },
  integrations: [serviceWorkerVersioning],
});
