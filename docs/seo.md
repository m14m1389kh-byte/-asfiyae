# سئوی سایت اصفیاء — گزارش نهایی

وضعیت اولیه: `docs/seo-audit.md`

## تنظیمات (data/site.json)
- `url`: دامنه‌ی اصلی، فقط مبدأ (مثل `https://example.ir`). تا خالی است canonical، hreflang، sitemap، داده‌ی ساختاریافته و آدرس تصویر اشتراک‌گذاری ساخته نمی‌شوند. این مقدار منبع قطعی دامنه‌ی تولید است و متغیر محیطی `SITE_URL` آن را override نمی‌کند.
- `googleSiteVerification`: مقدار `content` تگ تأیید Search Console.
- `ga4Id`: شناسه‌ی `G-XXXXXXXXXX`. تا خالی است هیچ اسکریپت گوگلی بارگذاری نمی‌شود.

## اتصال به Google Search Console
1. دامنه را وصل و `url` را پر کنید؛ سایت را دوباره بسازید و منتشر کنید (HTTPS روشن باشد).
2. در Search Console ملک «Domain» (با رکورد DNS) یا «URL prefix» (با تگ تأیید) بسازید.
3. `https://دامنه/sitemap.xml` را ثبت کنید.
4. با URL Inspection برای `/fa/` و `/en/` درخواست ایندکس بدهید.
5. بعد از انتشار، Rich Results Test و PageSpeed Insights را روی دامنه‌ی واقعی اجرا کنید.

## یادداشت میزبانی
- Cloudflare Pages: دستور `npm run build`، خروجی `dist`. فایل `_redirects` ریشه را ۳۰۱ به `/fa/` می‌برد.
- GitHub Pages با زیرمسیر: `BASE_PATH=/<project-path>/`. گوگل robots.txt داخل زیرمسیر را نمی‌خواند؛ دامنه‌ی اختصاصی بهتر است.

## بازگشت تغییرات
فایل‌های جدید: `src/components/Seo.astro`، `src/utils/seo.ts`، `src/pages/robots.txt.ts`، `src/pages/[sitemap].xml.ts`، `src/pages/[lang]/works/[slug].astro`، `public/seo/`، `public/_redirects`.
