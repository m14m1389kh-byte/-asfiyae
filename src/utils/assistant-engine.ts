// موتور پاسخ‌گویی دستیار: بدون سرور؛ فقط سؤال‌های data/assistant.json را تطبیق می‌دهد.
// ترتیب: ۱) خود سؤال یا عبارت جایگزین ۲) شباهت واژه‌ها (با تحمل غلط تایپی) ۳) پیشنهاد یا «نمی‌دانم»
export type Entry = { id: string; phrases: string[] };
export type Match =
  | { type: 'answer'; id: string }
  | { type: 'suggest'; ids: string[] }
  | { type: 'none' };

const ANSWER = 0.72; // کمتر از این پاسخ مستقیم داده نمی‌شود
const SUGGEST = 0.45; // کمتر از این حتی پیشنهاد هم داده نمی‌شود

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ۀة]/g, 'ه')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '') // اعراب و کشیده
    .replace(/\u200c/g, '') // نیم‌فاصله: «می‌سازید» = «میسازید»
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

// واژه‌های پرتکرار که موضوع سؤال را مشخص نمی‌کنند
const STOP = new Set(
  normalize(
    'و یا در به از که را رو با برای تا هم یک این ان آن است هست هستید هستیم دارید دارم داره ایا آیا چه چی چیه چیست چطور چگونه کدام کجا میشه می شود شود کنم کنید کنیم میکنم میکنید میکنیم بدهم بدم دهید میدهید میدید خواهم میخواهم میخوام شما تان تون من ما لطفا ' +
      'the a an is are am do does did you your i me my we of to in on for and or can could would please what how where which with about it',
  ).split(' '),
);
STOP.add('چجوری').add('چقدر').add('چقدره').add('چنده').add('کی').add('کار').add('انجام').add('امروز').add('کجاست').add('چیه');
// پسوندهای رایج گفتاری: «آدرستون»، «کارهاتون»، «قیمتش»
const SUFFIX = /(هایتان|هایتون|هاتون|هاتان|های|ها|تون|تان|مون|مان|شون|شان|ش)$/;
const stem = (w: string) => (w.replace(SUFFIX, '').length >= 3 ? w.replace(SUFFIX, '') : w);
const words = (text: string) =>
  normalize(text).split(' ').filter((w) => w && !STOP.has(w)).map(stem).filter((w) => !STOP.has(w));

// فاصله‌ی ویرایشی؛ برای تحمل یک غلط تایپی در واژه‌های بلند (دو غلط در خیلی بلندها)
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
function alike(a: string, b: string) {
  if (a === b) return 1;
  const short = Math.min(a.length, b.length);
  if (short < 4) return 0;
  if (a.startsWith(b) && a.length - b.length <= 3) return 0.9;
  if (short < 5) return b.startsWith(a) && b.length - a.length <= 3 ? 0.9 : 0;
  // پسوندها: «ویدیوی»، «posters»
  if (b.startsWith(a) && b.length - a.length <= 3) return 0.9;
  return distance(a, b) <= (short >= 8 ? 2 : 1) ? 0.8 : 0;
}

export function createMatcher(entries: Entry[]) {
  const list = entries.flatMap((e) => e.phrases.map((p) => ({ id: e.id, text: normalize(p), words: words(p) })));
  // واژه‌ای که در موضوع‌های زیادی هست (مثل «ویدیو») وزن کمتری دارد
  const topics = new Map<string, Set<string>>();
  list.forEach((p) => p.words.forEach((w) => (topics.get(w) ?? topics.set(w, new Set()).get(w)!).add(p.id)));
  const weight = (w: string) => 1 / Math.sqrt(topics.get(w)?.size || 1);

  // سهم واژه‌های from که جفتی در to دارند
  const cover = (from: string[], to: string[]) => {
    let hit = 0, total = 0;
    for (const w of from) {
      let best = 0, key = w;
      for (const o of to) {
        const s = alike(w, o);
        if (s > best) (best = s), (key = o);
      }
      const value = weight(key);
      total += value;
      hit += value * best;
    }
    return total ? hit / total : 0;
  };

  return (question: string): Match => {
    const text = normalize(question);
    if (!text) return { type: 'none' };
    const exact = list.find((p) => p.text === text || p.text.replaceAll(' ', '') === text.replaceAll(' ', ''));
    if (exact) return { type: 'answer', id: exact.id };

    const asked = words(question);
    const scores = new Map<string, number>();
    for (const p of list) {
      const forward = cover(asked, p.words), back = cover(p.words, asked);
      // هر دو طرف مهم است: سؤال بلند و نامربوط با یک واژه‌ی مشترک امتیاز نمی‌گیرد
      const score = forward + back ? (2 * forward * back) / (forward + back) : 0;
      // اگر بیشتر سؤال درباره‌ی چیز دیگری است، حتی پیشنهاد هم نمی‌شود
      if (forward < 0.45) continue;
      if (score > (scores.get(p.id) ?? 0)) scores.set(p.id, score);
    }
    const ranked = [...scores].sort((a, b) => b[1] - a[1]);
    const [first, second] = ranked;
    if (!first || first[1] < SUGGEST) return { type: 'none' };
    // دو موضوع نزدیک به هم: به‌جای حدس زدن، پرسیده می‌شود
    if (first[1] >= ANSWER && (!second || first[1] - second[1] > 0.06)) return { type: 'answer', id: first[0] };
    return { type: 'suggest', ids: ranked.filter(([, s]) => s >= SUGGEST).slice(0, 3).map(([id]) => id) };
  };
}
