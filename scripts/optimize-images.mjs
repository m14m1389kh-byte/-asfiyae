/**
 * تبدیل تصاویر موجود در public/assets/images به WebP با ابعاد مناسب وب.
 * استفاده: npm run optimize:images
 * فایل‌های اصلی jpg/png پس از تبدیل حذف می‌شوند (مگر --keep).
 */
import { readdirSync, statSync, unlinkSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const IMAGES_DIR = join(ROOT, 'public/assets/images');
const KEEP = process.argv.includes('--keep');
const MAX_WIDTH = 2000;
const QUALITY = 82;

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('sharp نصب نیست؛ ابتدا `npm install` را اجرا کنید.');
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

if (!existsSync(IMAGES_DIR)) {
  console.log('پوشه تصاویر پیدا نشد؛ کاری انجام نشد.');
  process.exit(0);
}

const files = walk(IMAGES_DIR).filter((f) =>
  ['.jpg', '.jpeg', '.png'].includes(extname(f).toLowerCase()),
);

if (files.length === 0) {
  console.log('تصویری برای تبدیل وجود ندارد.');
  process.exit(0);
}

let converted = 0;
for (const file of files) {
  const target = file.replace(/\.(jpg|jpeg|png)$/i, '.webp');
  try {
    await sharp(file)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 4 })
      .toFile(target);
    if (!KEEP) unlinkSync(file);
    converted += 1;
    console.log(`✓ ${file.replace(ROOT + '/', '')} → .webp`);
  } catch (err) {
    console.error(`✗ ${file}:`, err.message);
  }
}
console.log(`تبدیل تمام شد: ${converted} تصویر.`);
