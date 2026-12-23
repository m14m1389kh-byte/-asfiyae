/**
 * helper مرکزی مسیر رسانه‌ها — همه مسیرهای داخلی در JSON از ریشه /assets/ نوشته
 * می‌شوند و این تابع آن‌ها را با base path مخزن (GitHub Pages) تطبیق می‌دهد.
 */
export function asset(path: string | null | undefined): string {
  if (!path) return '';
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  const base = import.meta.env.BASE_URL; // مثال: '/' یا '/repository/'
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

/** آیا مسیر، URL خارجی است؟ */
export function isExternal(path: string): boolean {
  return /^(https?:)?\/\//.test(path);
}
