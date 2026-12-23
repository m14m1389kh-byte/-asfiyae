/**
 * اعتبارسنجی محتوای فایل‌محور — پیش از build و در GitHub Actions.
 * اجرا: npm run validate:content
 *
 * بررسی‌ها:
 *  - صحت parse شدن همه فایل‌های JSON
 *  - یکتا بودن id و slug (آثار + پشت‌صحنه، در کل مجموعه)
 *  - وجود دسته‌بندی ارجاع‌شده
 *  - وجود فایل محلی cover / poster / media
 *  - معتبر بودن URL خارجی و پروتکل‌های مجاز (https / mailto)
 *  - معتبر بودن تاریخ‌ها و نوع رسانه
 *  - فیلدهای ضروری و انواع داده
 *  - جلوگیری از نمایش پیش‌نویس‌ها در production (published=false هرگز نمایش داده نمی‌شود)
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = process.cwd();
const errors = [];
const warnings = [];

const MEDIA_TYPES = ['image', 'video', 'audio'];
const WORK_TYPES = [...MEDIA_TYPES, 'other'];
const ALLOWED_PROTOCOLS = ['https:', 'mailto:'];

function fail(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}

function loadJson(rel) {
  const abs = join(ROOT, rel);
  if (!existsSync(abs)) {
    fail(`فایل داده پیدا نشد: ${rel}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(abs, 'utf8'));
  } catch (err) {
    fail(`JSON نامعتبر در ${rel}: ${err.message}`);
    return null;
  }
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function isValidDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime());
}

function checkUrl(url, ctx) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail(`${ctx}: URL نامعتبر «${url}»`);
    return;
  }
  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    fail(`${ctx}: پروتکل غیرمجاز «${parsed.protocol}» (مجاز: https، mailto)`);
  }
  if (parsed.protocol === 'https:' && parsed.hostname === 'example.com') {
    warn(`${ctx}: URL از دامنه placeholder example.com است (پیش‌نمایش)`);
  }
}

/** مسیر داخلی باید start با /assets/ داشته و فایل آن در public/ موجود باشد */
function checkLocalPath(path, ctx) {
  if (!isNonEmptyString(path)) {
    fail(`${ctx}: مسیر خالی است`);
    return;
  }
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return;
  if (!path.startsWith('/')) {
    fail(`${ctx}: مسیر باید مطلق و از /assets/ شروع شود («${path}»)`);
    return;
  }
  if (!path.startsWith('/assets/')) {
    warn(`${ctx}: مسیر خارج از قرارداد /assets/ است («${path}»)`);
  }
  const abs = join(ROOT, 'public', path);
  if (!existsSync(abs)) {
    fail(`${ctx}: فایل رسانه پیدا نشد → public${path}`);
  }
}

function checkMediaList(media, ctx) {
  if (!Array.isArray(media)) {
    fail(`${ctx}: media باید آرایه باشد`);
    return;
  }
  media.forEach((m, i) => {
    const c = `${ctx} media[${i}]`;
    if (!m || typeof m !== 'object') {
      fail(`${c}: باید شیء باشد`);
      return;
    }
    if (!MEDIA_TYPES.includes(m.type)) fail(`${c}: نوع رسانه نامعتبر «${m.type}»`);
    if (!isNonEmptyString(m.src)) fail(`${c}: src خالی است`);
    else if (/^https:\/\//.test(m.src)) checkUrl(m.src, c);
    else checkLocalPath(m.src, c);
    if (m.poster !== undefined && m.poster !== null && m.poster !== '') {
      if (/^https:\/\//.test(m.poster)) checkUrl(m.poster, `${c} poster`);
      else checkLocalPath(m.poster, `${c} poster`);
    }
    if (m.embedSrc !== undefined && m.embedSrc !== null && m.embedSrc !== '') {
      if (!/^https:\/\//.test(m.embedSrc)) fail(`${c}: embedSrc باید https باشد`);
      else checkUrl(m.embedSrc, `${c} embedSrc`);
    }
    if (!isNonEmptyString(m.alt)) warn(`${c}: alt تصویر خالی است (دسترس‌پذیری)`);
  });
}

function checkSlugShape(slug, ctx) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail(`${ctx}: slug باید انگلیسی، کوچک و با خط تیره باشد («${slug}»)`);
  }
}

// ---------------------------------------------------------------------
// 1) بارگذاری فایل‌ها
// ---------------------------------------------------------------------
const site = loadJson('src/data/site.json');
const categories = loadJson('src/data/categories.json');
const works = loadJson('src/data/works.json');
const behindScenes = loadJson('src/data/behind-scenes.json');
const socialLinks = loadJson('src/data/social-links.json');
const capabilities = loadJson('src/data/capabilities.json');
const pages = loadJson('src/data/pages.json');

// ---------------------------------------------------------------------
// 2) دسته‌بندی‌ها
// ---------------------------------------------------------------------
const categoryIds = new Set();
if (Array.isArray(categories)) {
  categories.forEach((c, i) => {
    if (!c || !isNonEmptyString(c.id)) fail(`categories[${i}]: id خالی است`);
    else if (categoryIds.has(c.id)) fail(`categories[${i}]: id تکراری «${c.id}»`);
    else categoryIds.add(c.id);
    if (!isNonEmptyString(c?.label)) fail(`categories[${i}]: label خالی است`);
  });
} else if (categories !== null) {
  fail('categories.json باید آرایه باشد');
}

// ---------------------------------------------------------------------
// 3) آثار
// ---------------------------------------------------------------------
const seenIds = new Set();
const seenSlugs = new Set();

function claimId(id, ctx) {
  if (!isNonEmptyString(id)) {
    fail(`${ctx}: id خالی است`);
    return;
  }
  if (seenIds.has(id)) fail(`${ctx}: id تکراری «${id}»`);
  seenIds.add(id);
}

function claimSlug(slug, ctx) {
  if (!isNonEmptyString(slug)) {
    fail(`${ctx}: slug خالی است`);
    return;
  }
  if (seenSlugs.has(slug)) fail(`${ctx}: slug تکراری «${slug}»`);
  seenSlugs.add(slug);
}

function checkBoolean(v, field, ctx) {
  if (typeof v !== 'boolean') fail(`${ctx}: ${field} باید boolean باشد`);
}

const worksArray = Array.isArray(works) ? works : [];
if (works !== null && !Array.isArray(works)) fail('works.json باید آرایه باشد');

worksArray.forEach((w, i) => {
  const ctx = `works[${i}]${w?.slug ? ` (${w.slug})` : ''}`;
  if (!w || typeof w !== 'object') {
    fail(`${ctx}: باید شیء باشد`);
    return;
  }
  claimId(w.id, ctx);
  claimSlug(w.slug, ctx);
  if (w.slug) checkSlugShape(w.slug, ctx);
  if (!isNonEmptyString(w.title)) fail(`${ctx}: title خالی است`);
  if (!isNonEmptyString(w.description)) fail(`${ctx}: description خالی است`);
  if (!WORK_TYPES.includes(w.type)) fail(`${ctx}: type نامعتبر «${w.type}»`);
  if (!categoryIds.has(w.categoryId))
    fail(`${ctx}: categoryId «${w.categoryId}» در categories.json وجود ندارد`);
  checkBoolean(w.published, 'published', ctx);
  if (w.isPlaceholder !== undefined) checkBoolean(w.isPlaceholder, 'isPlaceholder', ctx);
  if (w.publishedAt !== undefined && w.publishedAt !== null && w.publishedAt !== '') {
    if (!isValidDate(w.publishedAt)) fail(`${ctx}: publishedAt نامعتبر «${w.publishedAt}»`);
  }
  if (!isNonEmptyString(w.cover)) fail(`${ctx}: cover خالی است`);
  else if (/^https:\/\//.test(w.cover)) checkUrl(w.cover, `${ctx} cover`);
  else checkLocalPath(w.cover, `${ctx} cover`);
  checkMediaList(w.media ?? [], ctx);
  if (w.originalUrl !== undefined && w.originalUrl !== null && w.originalUrl !== '') {
    checkUrl(w.originalUrl, `${ctx} originalUrl`);
  }
  if (w.layout !== undefined && !['centered', 'split'].includes(w.layout)) {
    fail(`${ctx}: layout نامعتبر «${w.layout}»`);
  }
  if (w.order !== undefined && typeof w.order !== 'number') {
    fail(`${ctx}: order باید عدد باشد`);
  }
  if (w.published === false) {
    warn(`${ctx}: پیش‌نویس است و در سایت عمومی نمایش داده نخواهد شد`);
  }
});

// ---------------------------------------------------------------------
// 4) پشت‌صحنه
// ---------------------------------------------------------------------
const behindArray = Array.isArray(behindScenes) ? behindScenes : [];
if (behindScenes !== null && !Array.isArray(behindScenes))
  fail('behind-scenes.json باید آرایه باشد');

const workIds = new Set(worksArray.map((w) => w?.id));
behindArray.forEach((b, i) => {
  const ctx = `behind-scenes[${i}]${b?.slug ? ` (${b.slug})` : ''}`;
  if (!b || typeof b !== 'object') {
    fail(`${ctx}: باید شیء باشد`);
    return;
  }
  claimId(b.id, ctx);
  claimSlug(b.slug, ctx);
  if (b.slug) checkSlugShape(b.slug, ctx);
  if (!isNonEmptyString(b.title)) fail(`${ctx}: title خالی است`);
  if (!isNonEmptyString(b.description)) fail(`${ctx}: description خالی است`);
  checkBoolean(b.published, 'published', ctx);
  if (b.publishedAt && !isValidDate(b.publishedAt))
    fail(`${ctx}: publishedAt نامعتبر «${b.publishedAt}»`);
  if (!isNonEmptyString(b.cover)) fail(`${ctx}: cover خالی است`);
  else checkLocalPath(b.cover, `${ctx} cover`);
  checkMediaList(b.media ?? [], ctx);
  if (b.relatedWorkId && !workIds.has(b.relatedWorkId))
    fail(`${ctx}: relatedWorkId «${b.relatedWorkId}» در works.json نیست`);
  if (b.isPlaceholder !== undefined) checkBoolean(b.isPlaceholder, 'isPlaceholder', ctx);
});

// ---------------------------------------------------------------------
// 5) شبکه‌های اجتماعی
// ---------------------------------------------------------------------
const socialArray = Array.isArray(socialLinks) ? socialLinks : [];
if (socialLinks !== null && !Array.isArray(socialLinks))
  fail('social-links.json باید آرایه باشد');

const socialIds = new Set();
socialArray.forEach((s, i) => {
  const ctx = `social-links[${i}]`;
  if (!s || typeof s !== 'object') {
    fail(`${ctx}: باید شیء باشد`);
    return;
  }
  if (!isNonEmptyString(s.id)) fail(`${ctx}: id خالی است`);
  else if (socialIds.has(s.id)) fail(`${ctx}: id تکراری «${s.id}»`);
  else socialIds.add(s.id);
  if (!isNonEmptyString(s.network)) fail(`${ctx}: network خالی است`);
  checkBoolean(s.enabled, 'enabled', ctx);
  if (s.enabled) {
    if (!isNonEmptyString(s.url)) fail(`${ctx}: شبکه فعال بدون url معتبر نیست`);
    else checkUrl(s.url, ctx);
  }
});

// ---------------------------------------------------------------------
// 6) توانمندی‌ها
// ---------------------------------------------------------------------
const capArray = Array.isArray(capabilities) ? capabilities : [];
if (capabilities !== null && !Array.isArray(capabilities))
  fail('capabilities.json باید آرایه باشد');

const capIds = new Set();
capArray.forEach((c, i) => {
  const ctx = `capabilities[${i}]`;
  if (!c || typeof c !== 'object') {
    fail(`${ctx}: باید شیء باشد`);
    return;
  }
  if (!isNonEmptyString(c.id)) fail(`${ctx}: id خالی است`);
  else if (capIds.has(c.id)) fail(`${ctx}: id تکراری «${c.id}»`);
  else capIds.add(c.id);
  if (!isNonEmptyString(c.title)) fail(`${ctx}: title خالی است`);
  if (!isNonEmptyString(c.description)) fail(`${ctx}: description خالی است`);
  if (c.isPlaceholder !== undefined) checkBoolean(c.isPlaceholder, 'isPlaceholder', ctx);
});

// ---------------------------------------------------------------------
// 7) site.json و pages.json
// ---------------------------------------------------------------------
if (site && typeof site === 'object') {
  if (!isNonEmptyString(site.name)) fail('site.json: name خالی است');
  if (!isNonEmptyString(site.nameEn)) fail('site.json: nameEn خالی است');
  if (!isNonEmptyString(site.description)) fail('site.json: description خالی است');
  if (!Array.isArray(site.nav) || site.nav.length === 0)
    fail('site.json: nav باید آرایه غیرخالی باشد');
  else {
    site.nav.forEach((n, i) => {
      if (!isNonEmptyString(n?.label) || !isNonEmptyString(n?.to))
        fail(`site.json: nav[${i}] به label و to نیاز دارد`);
    });
  }
  const fc = site.contact?.formConfig;
  if (fc) {
    if (!['none', 'endpoint', 'mailto'].includes(fc.mode))
      fail(`site.json: formConfig.mode نامعتبر «${fc.mode}»`);
    if (fc.mode === 'endpoint' && !isNonEmptyString(fc.endpoint))
      fail('site.json: mode=endpoint است اما endpoint خالی است');
    if (fc.mode === 'mailto' && !isNonEmptyString(fc.mailto))
      fail('site.json: mode=mailto است اما mailto خالی است');
    if (fc.endpoint) checkUrl(fc.endpoint, 'site.json formConfig.endpoint');
  }
  if (site.contact?.email) checkUrl(site.contact.email, 'site.json contact.email');
}

if (pages && typeof pages === 'object') {
  for (const key of ['about', 'collaborate', 'contact', 'works', 'behindScenes']) {
    if (!pages[key]) warn(`pages.json: بخش «${key}» تعریف نشده است`);
  }
}

// ---------------------------------------------------------------------
// گزارش
// ---------------------------------------------------------------------
console.log('\n══ بررسی محتوا (validate:content) ══');
if (warnings.length) {
  console.log(`\n⚠ هشدارها (${warnings.length}):`);
  warnings.forEach((w) => console.log('  - ' + w));
}
if (errors.length) {
  console.error(`\n✖ خطاها (${errors.length}):`);
  errors.forEach((e) => console.error('  - ' + e));
  console.error('\nاعتبارسنجی ناموفق بود؛ build متوقف شد.\n');
  process.exit(1);
}
console.log(
  `\n✔ محتوا معتبر است — ${worksArray.length} اثر، ${behbehCount()} پشت‌صحنه، ${socialArray.filter((s) => s.enabled).length} شبکه اجتماعی فعال.\n`,
);

function behbehCount() {
  return behindArray.length;
}
