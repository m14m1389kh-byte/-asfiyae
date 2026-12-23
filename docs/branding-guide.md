# راهنمای تعویض لوگو، فونت و رسانه‌ها

## ۱. لوگو

**وضعیت فعلی:** تا دریافت فایل واقعی از کارفرما، از placeholder متنی
**ASFIYAE / اصفیاء** استفاده می‌شود (مارک «ا» در جعبه آبی + نام فارسی و
لاتین). این مارک به‌عنوان لوگوی نهایی معرفی نمی‌شود.

**مراحل جایگزینی:**

1. فایل لوگو (ترجیحاً SVG یا PNG باکیفیت با پس‌زمینه شفاف) را در
   `public/assets/brand/logo.svg` قرار دهید.
2. در دو فایل زیر، جایگزین کنید:
   - `src/components/navigation/Header.tsx` (بخش `<Link className="brand">`)
   - `src/components/layout/Footer.tsx` (بخش `.brand`)
3. نسبت ابعاد و فضای امن لوگو را حفظ کنید؛ **بازطراحی، کشیدگی یا دستکاری
   شکل لوگو ممنوع است.**

```tsx
<img src={asset('/assets/brand/logo.svg')} alt="اصفیاء" className="brand__logo" />
```

## ۲. فونت

**وضعیت فعلی:** فونت **Vazirmatn** (وزیرمتن، مجوز OFL) از بسته
`@fontsource-variable/vazirmatn` نصب شده و فایل‌های woff2 در زمان build به‌صورت
**محلی** در `dist/assets/` قرار می‌گیرند — هیچ CDN خارجی در کار نیست.

**تعویض فونت (مثلاً Peyda):**

1. بسته فونت را از npm نصب کنید (اگر موجود است):
   `npm install @fontsource-variable/peyda` — یا فایل‌های woff2 را در
   `public/assets/fonts/` بگذارید و با `@font-face` معرفی کنید.
2. در `src/main.tsx` import فونت قبلی را حذف و فونت جدید را اضافه کنید.
3. در `src/styles/tokens.css` مقدار `--font-sans` را تغییر دهید:

```css
--font-sans: 'Peyda Variable', Vazirmatn, Tahoma, sans-serif;
```

4. وزن‌ها و سلسله‌مراتب اندازه (`--fs-*`) در همان فایل قابل تنظیم‌اند.

## ۳. رسانه‌ها (تصویر، ویدئو، صوت)

### مسیرهای قراردادی

```
public/assets/images/works/           تصاویر آثار
public/assets/images/behind-scenes/   تصاویر پشت‌صحنه
public/assets/images/hero/            تصاویر شاخص و بنرها
public/assets/images/about/           تصاویر صفحه درباره
public/assets/videos/                 ویدیوهای سبک (اختیاری)
public/assets/brand/                  لوگو و هویت بصری
public/assets/fonts/                  فونت‌های دستی
```

### قواعد

- نام فایل‌ها: انگلیسی، کوچک، بدون فاصله (خط‌تیره مجاز): `project-x-cover.webp`
- تصاویر: WebP ترجیحاً با `npm run optimize:images` (حداکثر عرض ۲۰۰۰px)
- مسیر در JSON **همیشه** از ریشه `/assets/...` شروع شود؛ پیشوند مخزن
  (base path) را دستی اضافه نکنید — تابع `asset()` این کار را انجام می‌دهد.
- **ویدیوهای حجیم را در Git نگذارید** (محدودیت چند صد مگابایتی GitHub و سرعت
  clone). از میزبان ویدیوی معتبر استفاده کنید و URL آن را در `media[].src`
  قرار دهید.
- برای ویدیو: `poster` (پوستر) + `preload="metadata"` تنظیم شده تا فایل بدون
  نیاز کامل دانلود نشود. autoplay صدا هرگز وجود ندارد.
- embed خارجی (مثلاً آپارات/یوتیوب): فقط با `embedSrc` با پروتکل https و
  تأیید مدیر.

### جایگزینی تصویر یک اثر

1. فایل جدید را در پوشه بگذارید.
2. `cover` و `media[].src` (و در صورت وجود `poster`) را در `works.json`
   به فایل جدید تغییر دهید.
3. `coverAlt` را متناسب با تصویر جدید به‌روزرسانی کنید.
4. `npm run validate:content` و `npm run build` را اجرا و تغییرات را push کنید.

## ۴. favicon

`public/favicon.svg` — در صورت دریافت favicon واقعی، همین مسیر را جایگزین کنید.
