// رفتار پنجره‌ی دستیار اصفیاء. همه‌ی متن‌ها با textContent نوشته می‌شوند (بدون HTML).
import data from '../../data/assistant.json';
import { createMatcher } from '../utils/assistant-engine';

type Lang = 'fa' | 'en';
type Item = (typeof data.items)[number] & { link?: { path: string; label: Record<Lang, string> } };

export function start(host: HTMLElement) {
  const lang = host.dataset.lang as Lang;
  const items = data.items as Item[];
  const byId = new Map(items.map((i) => [i.id, i]));
  // هر دو زبان تطبیق داده می‌شوند؛ پاسخ به زبان صفحه است
  const match = createMatcher(items.map((i) => ({ id: i.id, phrases: [i.q.fa, i.q.en, ...i.alt.fa, ...i.alt.en] })));
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

  const $ = <T extends Element>(s: string) => host.querySelector<T>(s)!;
  const launch = $<HTMLButtonElement>('.as-launch');
  const panel = $<HTMLElement>('.as-panel');
  const log = $<HTMLElement>('.as-log');
  const form = $<HTMLFormElement>('.as-form');
  const input = form.querySelector('input')!;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') =>
    Object.assign(document.createElement(tag), { className, textContent: text });

  function chips(list: { label: string; run: () => void }[]) {
    const box = el('div', 'as-chips');
    for (const c of list) {
      const b = el('button', 'as-chip', c.label);
      b.type = 'button';
      b.addEventListener('click', c.run);
      box.append(b);
    }
    return box;
  }
  const questions = (list: Item[]) => chips(list.map((i) => ({ label: i.q[lang], run: () => ask(i.q[lang], i) })));

  function reply(text: string, link?: { path: string; label: Record<Lang, string> }, extra?: HTMLElement) {
    const msg = el('div', 'as-msg as-bot');
    msg.append(el('p', '', text));
    if (link) msg.append(Object.assign(el('a', 'as-link', link.label[lang]), { href: `${base}${lang}/${link.path}` }));
    log.append(msg);
    if (extra) log.append(extra);
    return msg;
  }

  // دکمه‌های دسته‌بندی؛ با انتخاب هر دسته، پرسش‌هایش نشان داده می‌شود
  const categories = () =>
    chips(
      data.categories.filter((c) => !('hidden' in c)).map((c) => ({
        label: c.title[lang],
        run: () => {
          log.append(questions(items.filter((i) => i.category === c.id)));
          log.scrollTop = log.scrollHeight;
        },
      })),
    );

  function ask(text: string, known?: Item) {
    const mine = el('div', 'as-msg as-me', text);
    log.append(mine);
    const found = known ? ({ type: 'answer', id: known.id } as const) : match(text);
    if (found.type === 'answer') {
      const item = byId.get(found.id)!;
      reply(item.a[lang], item.link);
    } else if (found.type === 'suggest') {
      reply(data.texts.maybe[lang], undefined, questions(found.ids.map((id) => byId.get(id)!)));
    } else reply(data.texts.fallback[lang], data.fallbackLink, categories());
    // پرسش کاربر بالای دید می‌ماند تا پاسخ از ابتدا خوانده شود
    log.scrollTop = mine.offsetTop - 12;
  }

  function toggle(open: boolean) {
    panel.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    host.classList.toggle('is-open', open);
    // در گوشی صفحه‌کلید خودبه‌خود باز نمی‌شود
    if (open && matchMedia('(pointer: fine)').matches) input.focus();
    else if (!open) launch.focus({ preventScroll: true });
    else $<HTMLButtonElement>('.as-close').focus();
  }

  launch.addEventListener('click', () => toggle(panel.hidden));
  $('.as-close').addEventListener('click', () => toggle(false));
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggle(false);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    ask(text);
  });

  reply(lang === 'fa' ? 'سلام! من دستیار اصفیاء هستم. سؤال خود را بنویسید یا یک موضوع را انتخاب کنید.' : 'Hello! I am the ASFIYAE assistant. Type your question or pick a topic.', undefined, categories());
  toggle(true);
}
