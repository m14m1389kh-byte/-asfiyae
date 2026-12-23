import { useEffect } from 'react';
import { site } from '../utils/data';

interface MetaOptions {
  title?: string;
  description?: string;
  /** مسیر نسبی برای canonical/og:url — مثال: /works */
  path?: string;
}

function absoluteUrl(path: string): string | null {
  const origin = import.meta.env.VITE_SITE_URL as string | undefined;
  if (!origin) return null;
  const base = import.meta.env.BASE_URL;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const route = path === '/' ? '' : `#${path}`;
  return `${normalizedOrigin}${normalizedBase}${route}`;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** به‌روزرسانی عنوان، توضیح و متادیتای اشتراک‌گذاری برای هر صفحه */
export function useDocumentMeta({ title, description, path }: MetaOptions): void {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.nameEn}`;
    const desc = description || site.description;

    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);

    const url = path ? absoluteUrl(path) : null;
    if (url) {
      setMeta('property', 'og:url', url);
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = url;
    }
  }, [title, description, path]);
}
