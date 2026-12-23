# مجوزهای وابستگی‌های Third-Party

این پروژه از کتابخانه‌های متن‌باز زیر استفاده می‌کند. همه آن‌ها در زمان build
به‌صورت محلی در خروجی قرار می‌گیرند؛ هیچ CDN خارجی یا وابستگی اجباری بیرونی
در سایت نیست.

| بسته | مجوز | استفاده |
|---|---|---|
| [react](https://github.com/facebook/react) / [react-dom](https://github.com/facebook/react) | MIT | چارچوب رابط کاربری |
| [react-router-dom](https://github.com/remix-run/react-router) | MIT | مسیریابی hash |
| [lucide-react](https://lucide.dev) | ISC | آیکون‌های رابط (بدون آیکون‌های برند) |
| [vite](https://vite.dev) / [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) | MIT | ساخت و توسعه |
| [typescript](https://github.com/microsoft/TypeScript) | Apache-2.0 | بررسی انواع داده |
| [@fontsource-variable/vazirmatn](https://fontsource.org/fonts/vazirmatn) | OFL 1.1 | فونت وزیرمتن (فایل‌های محلی woff2) |
| [sharp](https://github.com/lovell/sharp) | Apache-2.0 | تبدیل تصاویر به WebP (فقط توسعه؛ در خروجی نهایی نیست) |
| [vazirmatn](https://github.com/rastikerdar/vazirmatn) — طراحی فونت | SIL Open Font License 1.1 | فونت فارسی اصلی سایت |

## فونت وزیرمتن (Vazirmatn)

وزیرمتن با مجوز **SIL Open Font License 1.1** منتشر شده است. طبق این مجوز:

- می‌توان از فونت در وب‌سایت‌ها و اسناد تجاری استفاده کرد.
- نباید فونت را به‌تنهایی به‌عنوان محصول فروخت.
- متن کامل مجوز: <https://openfontlicense.org>

## لوگو و محتوای برند

- فایل لوگوی رسمی اصفیاء هنوز ارائه نشده است و از placeholder متنی استفاده
  می‌شود. محتوای برند متعلق به گروه اصفیاء است.
- تصاویر پیش‌نمایش فعلی تولیدشده برای نمایش ساختار سایت هستند و آثار واقعی
  گروه نیستند (با فیلد `isPlaceholder` مشخص شده‌اند).

## مجوز خود پروژه

محتوای اختصاصی این مخزن (کد، متن‌ها و پیکربندی‌ها) تا زمان تعیین توسط کارفرما
متعلق به گروه هنر رسانه‌ای اصفیاء است.
