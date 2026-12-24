export const langs = ['fa', 'en'] as const;
export type Lang = (typeof langs)[number];

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const asset = (path: string) => base + path.replace(/^\//, '');
export const url = (lang: Lang, path = '') => `${base}${lang}/${path}`;

export const ui = {
  fa: {
    home: 'صفحه اصلی', works: 'نمونه‌کارها', allWorks: 'همه نمونه‌کارها', backstage: 'پشت صحنه',
    about: 'درباره ما', contact: 'ارتباط با ما', featured: 'آثار منتخب', latest: 'جدیدترین آثار',
    order: 'سفارش پروژه', social: 'شبکه‌های اجتماعی', favorites: 'علاقه‌مندی‌ها', search: 'جستجو', searchTitle: 'جستجوی نمونه‌کارها',
    searchHint: 'عنوان، دسته‌بندی یا برچسب', searchPlaceholder: 'جستجو در نمونه‌کارها…',
    allCategories: 'همه دسته‌ها', category: 'دسته‌بندی', quickSearch: 'جستجوی سریع:',
    noResults: 'نتیجه‌ای پیدا نشد.', noWorks: 'هنوز اثری ثبت نشده است.',
    menu: 'منو', mainMenu: 'منوی اصلی', close: 'بستن', theme: 'تغییر حالت روشن و تاریک',
    categories: 'بخش‌ها', quickAccess: 'دسترسی سریع', skip: 'رفتن به محتوای اصلی',
    switchLang: 'English', switchShort: 'EN', soon: 'این بخش به‌زودی ساخته می‌شود.',
    scroll: 'اسکرول کنید', view: 'مشاهده', placeholder: 'جای اثر شما',
    placeholderText: 'این کارت موقت است. بعد از ثبت آثار، تصویر و توضیح هر اثر اینجا نمایش داده می‌شود.',
  },
  en: {
    home: 'Home', works: 'Works', allWorks: 'All works', backstage: 'Behind the Scenes',
    about: 'About', contact: 'Contact', featured: 'Featured', latest: 'Latest works',
    order: 'Order a project', social: 'Social media', favorites: 'Favorites', search: 'Search', searchTitle: 'Search works',
    searchHint: 'Title, category or tag', searchPlaceholder: 'Search works…',
    allCategories: 'All categories', category: 'Category', quickSearch: 'Quick search:',
    noResults: 'No results found.', noWorks: 'No works have been added yet.',
    menu: 'Menu', mainMenu: 'Main menu', close: 'Close', theme: 'Toggle light and dark mode',
    categories: 'Sections', quickAccess: 'Quick access', skip: 'Skip to content',
    switchLang: 'فارسی', switchShort: 'فا', soon: 'This section is coming soon.',
    scroll: 'Scroll', view: 'View', placeholder: 'Your work here',
    placeholderText: 'This is a temporary card. Once works are added, each work’s image and description appear here.',
  },
} as const;
