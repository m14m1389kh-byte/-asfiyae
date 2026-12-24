import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

// دامنه‌ی اصلی سایت برای canonical، sitemap و Open Graph (مثلاً https://example.ir)
const { url } = JSON.parse(readFileSync(new URL('./data/site.json', import.meta.url), 'utf8'));

// برای GitHub Pages: BASE_PATH=/نام-مخزن/ npm run build
export default defineConfig({
  site: process.env.SITE_URL || url || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  server: { host: true },
  vite: { server: { allowedHosts: true } },
});
