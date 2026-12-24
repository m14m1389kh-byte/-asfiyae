import type { APIRoute } from 'astro';
import { langs, url } from '../utils/i18n';
import { pages, realProjects } from '../utils/seo';

// sitemap آدرس کامل می‌خواهد؛ بدون دامنه ساخته نمی‌شود
export const getStaticPaths = () => (import.meta.env.SITE ? [{ params: { sitemap: 'sitemap' } }] : []);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const GET: APIRoute = ({ site }) => {
  const abs = (p: string) => esc(new URL(p, site).href);
  const entries = [
    ...Object.entries(pages).filter(([, p]) => p.index).map(([page]) => ({ path: page ? `${page}/` : '', image: '' })),
    ...realProjects.map((p) => ({ path: `works/${p.slug}/`, image: p.cover })),
  ];
  const body = entries.flatMap(({ path, image }) =>
    langs.map((lang) => `  <url>
    <loc>${abs(url(lang, path))}</loc>
${[...langs.map((l) => [l, l]), ['x-default', 'fa'] as const].map(([code, l]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${abs(url(l as 'fa' | 'en', path))}"/>`).join('\n')}${image ? `\n    <image:image><image:loc>${abs(image)}</image:loc></image:image>` : ''}
  </url>`),
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body.join('\n')}
</urlset>
`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
