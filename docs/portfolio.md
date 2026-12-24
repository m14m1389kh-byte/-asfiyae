# افزودن نمونه‌کار

فایل‌ها را در `public/media/portfolio/` بگذارید و برای هر اثر یک مورد در `data/projects.json` اضافه کنید:

```json
[
  {
    "id": "1",
    "slug": "my-first-work",
    "title": { "fa": "عنوان اثر", "en": "Title" },
    "description": { "fa": "توضیح کوتاه", "en": "Short description" },
    "category": "video",
    "orientation": "vertical",
    "cover": "media/portfolio/cover.webp",
    "media": ["media/portfolio/video.mp4"]
  }
]
```

- `category`: یکی از `video`، `poster`، `ai-video`
- `orientation`: برای ویدیوها `vertical` (۹:۱۶) یا `horizontal` (۱۶:۹)؛ پوستر لازم ندارد
- `cover`: تصویر کارت. `media`: فایل ویدیو؛ برای پوستر می‌تواند خالی باشد

تا وقتی یک بخش اثری نداشته باشد، کارت‌های موقت «نمونه» در آن نمایش داده می‌شود.
