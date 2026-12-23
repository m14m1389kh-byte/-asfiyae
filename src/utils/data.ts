/**
 * دسترسی به داده‌های فایل‌محور — همه JSONها در زمان build بسته‌بندی می‌شوند.
 * قواعد نمایش:
 *  - published=false هرگز نمایش داده نمی‌شود (پیش‌نویس).
 *  - placeholderها با بج «پیش‌نمایش» نمایش داده می‌شوند و با
 *    VITE_HIDE_PLACEHOLDERS=true در production پنهان می‌شوند.
 */
import siteData from '../data/site.json';
import worksData from '../data/works.json';
import categoriesData from '../data/categories.json';
import behindData from '../data/behind-scenes.json';
import socialsData from '../data/social-links.json';
import capabilitiesData from '../data/capabilities.json';
import pagesData from '../data/pages.json';
import type {
  BehindSceneItem,
  Capability,
  Category,
  PagesData,
  SiteData,
  SocialLink,
  Work,
} from '../types';

export const site = siteData as unknown as SiteData;
export const allWorks = worksData as unknown as Work[];
export const categories = categoriesData as unknown as Category[];
export const allBehindScenes = behindData as unknown as BehindSceneItem[];
export const socialLinks = socialsData as unknown as SocialLink[];
export const capabilities = capabilitiesData as unknown as Capability[];
export const pages = pagesData as unknown as PagesData;

/**
 * پنهان‌سازی placeholderها در production:
 * فقط کافی است در GitHub Actions متغیر VITE_HIDE_PLACEHOLDERS=true ست شود.
 */
export const hidePlaceholders: boolean =
  import.meta.env.PROD && import.meta.env.VITE_HIDE_PLACEHOLDERS === 'true';

function visible<T extends { published?: boolean; isPlaceholder?: boolean }>(
  items: T[],
): T[] {
  return items.filter((item) => {
    if (item.published === false) return false;
    if (hidePlaceholders && item.isPlaceholder === true) return false;
    return true;
  });
}

/** آثار منتشرشده مرتب‌شده بر اساس order سپس تاریخ */
export function getPublishedWorks(): Work[] {
  return visible(allWorks).sort((a, b) => {
    const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
  });
}

export function getFeaturedWorks(limit = 6): Work[] {
  const published = getPublishedWorks();
  const featured = published.filter((w) => w.featured);
  const rest = published.filter((w) => !w.featured);
  return [...featured, ...rest].slice(0, limit);
}

export function getWorkBySlug(slug: string): Work | undefined {
  return getPublishedWorks().find((w) => w.slug === slug);
}

export function getRelatedWorks(work: Work, limit = 3): Work[] {
  return getPublishedWorks()
    .filter((w) => w.id !== work.id && w.categoryId === work.categoryId)
    .slice(0, limit);
}

export function getPublishedBehindScenes(): BehindSceneItem[] {
  return visible(allBehindScenes).sort((a, b) => {
    const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
  });
}

export function getEnabledSocials(): SocialLink[] {
  return socialLinks
    .filter((s) => s.enabled)
    .filter((s) => (hidePlaceholders ? s.isPlaceholder !== true : true))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getPublishedCapabilities(): Capability[] {
  return capabilities
    .filter((c) => (hidePlaceholders ? c.isPlaceholder !== true : true))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getCategoryLabel(id: string): string {
  return categories.find((c) => c.id === id)?.label ?? '';
}

export function getCategoryCounts(): Record<string, number> {
  const counts: Record<string, number> = { all: getPublishedWorks().length };
  for (const cat of categories) {
    counts[cat.id] = getPublishedWorks().filter((w) => w.categoryId === cat.id).length;
  }
  return counts;
}

export type WorkSort = 'priority' | 'newest' | 'oldest';

export function sortWorks(works: Work[], sort: WorkSort): Work[] {
  const copy = [...works];
  if (sort === 'newest') {
    return copy.sort((a, b) =>
      (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
    );
  }
  if (sort === 'oldest') {
    return copy.sort((a, b) =>
      (a.publishedAt ?? '').localeCompare(b.publishedAt ?? ''),
    );
  }
  return copy.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function searchWorks(query: string): Work[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return getPublishedWorks().filter((w) => {
    const haystack = [
      w.title,
      w.description,
      w.longDescription ?? '',
      ...(w.tags ?? []),
      getCategoryLabel(w.categoryId),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function searchBehindScenes(query: string): BehindSceneItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return getPublishedBehindScenes().filter((b) =>
    [b.title, b.description, ...(b.tags ?? [])].join(' ').toLowerCase().includes(q),
  );
}
