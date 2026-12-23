/**
 * تولید فایل‌های SEO در زمان build:
 * - sitemap.xml   (فقط صفحات عمومی و منتشرشده)
 * - robots.txt
 * - 404.html      (صفحه 404 اختصاصی، سازگار با base path)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

interface SeoOptions {
  base: string;
  siteUrl: string;
}

interface SlugItem {
  slug?: string;
  published?: boolean;
  isPlaceholder?: boolean;
}

function readJson<T>(relPath: string): T | null {
  try {
    return JSON.parse(readFileSync(resolve(ROOT, relPath), 'utf8')) as T;
  } catch {
    return null;
  }
}

function stripSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function generateSeoFiles({ base, siteUrl }: SeoOptions): void {
  const distDir = resolve(ROOT, 'dist');
  if (!existsSync(distDir)) mkdirSync(distDir, { recursive: true });

  const works = readJson<SlugItem[]>('src/data/works.json') ?? [];
  const behindScenes = readJson<SlugItem[]>('src/data/behind-scenes.json') ?? [];

  const staticRoutes = [
    '',
    '/works',
    '/behind-scenes',
    '/about',
    '/collaborate',
    '/contact',
  ];

  const hashRoutes: string[] = [...staticRoutes];
  for (const w of works) {
    if (w.published && w.slug) hashRoutes.push(`/works/${w.slug}`);
  }
  for (const b of behindScenes) {
    if (b.published && b.slug) hashRoutes.push(`/behind-scenes/${b.slug}`);
  }

  const origin = stripSlash(siteUrl);

  // ---------- sitemap.xml ----------
  if (origin) {
    const urls = hashRoutes
      .map((route) => {
        const path = route === '' ? '' : `#${route}`;
        const loc = `${origin}${base === '/' ? '/' : stripSlash(base) + '/'}${path}`;
        const isHome = route === '';
        return `  <url>\n    <loc>${loc}</loc>\n    <changefreq>${isHome ? 'weekly' : 'monthly'}</changefreq>\n    <priority>${isHome ? '1.0' : '0.7'}</priority>\n  </url>`;
      })
      .join('\n');

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    writeFileSync(resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');
    console.log(`[seo] sitemap.xml نوشته شد (${hashRoutes.length} آدرس)`);
  } else {
    console.warn(
      '[seo] VITE_SITE_URL تنظیم نشده است؛ sitemap.xml تولید نشد. در GitHub Actions این متغیر به‌صورت خودکار ست می‌شود.',
    );
  }

  // ---------- robots.txt ----------
  const robotsLines = ['User-agent: *', 'Allow: /'];
  if (origin) robotsLines.push('', `Sitemap: ${origin}/sitemap.xml`);
  writeFileSync(resolve(distDir, 'robots.txt'), robotsLines.join('\n') + '\n', 'utf8');
  console.log('[seo] robots.txt نوشته شد');

  // ---------- 404.html ----------
  try {
    const template = readFileSync(resolve(ROOT, 'scripts/404-template.html'), 'utf8');
    const html = template.replaceAll('__BASE__', base);
    writeFileSync(resolve(distDir, '404.html'), html, 'utf8');
    console.log('[seo] 404.html نوشته شد');
  } catch (err) {
    console.warn('[seo] الگوی 404 پیدا نشد:', err instanceof Error ? err.message : err);
  }
}
