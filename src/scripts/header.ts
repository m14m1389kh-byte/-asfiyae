const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const desktop = matchMedia('(min-width: 1024px)');

// تم
$$('[data-theme-toggle]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('asfiyae-theme', next); } catch {}
  }),
);

// تعداد علاقه‌مندی‌ها
try {
  const list = JSON.parse(localStorage.getItem('asfiyae-favorites') || '[]');
  const badge = $('[data-fav-count]');
  if (badge && Array.isArray(list) && list.length) {
    badge.textContent = list.length.toLocaleString(root.lang === 'fa' ? 'fa-IR' : 'en');
    badge.hidden = false;
  }
} catch {}

// جمع شدن ردیف بالا هنگام اسکرول (فقط دسکتاپ)
const header = $('#hdr')!;
let lastY = scrollY;
let up = 0;
function onScroll() {
  const y = scrollY;
  const delta = y - lastY;
  lastY = y;
  if (!desktop.matches || y <= 72) { header.classList.remove('is-scrolled'); up = 0; return; }
  if (delta > 0) { header.classList.add('is-scrolled'); up = 0; }
  else if (delta < 0 && (up -= delta) >= 30) { header.classList.remove('is-scrolled'); up = 0; }
}
addEventListener('scroll', onScroll, { passive: true });
desktop.addEventListener('change', onScroll);
onScroll();

// منوی نمونه‌کارها
const mega = $('[data-mega]')!;
const trigger = $('button[aria-controls]', mega)!;
const panel = $('.mega-panel', mega)!;
let timer: number | undefined;
let openedByHover = false;
const setMega = (open: boolean) => {
  clearTimeout(timer);
  panel.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
  if (!open) openedByHover = false;
};
trigger.addEventListener('click', () => {
  if (openedByHover) { openedByHover = false; return; }
  setMega(panel.hidden);
});
mega.addEventListener('pointerenter', (e) => {
  if (e.pointerType !== 'mouse') return;
  clearTimeout(timer);
  if (panel.hidden) { setMega(true); openedByHover = true; }
});
mega.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse') timer = window.setTimeout(() => setMega(false), 180);
});
mega.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !mega.contains(e.relatedTarget as Node)) setMega(false);
});
document.addEventListener('click', (e) => { if (!mega.contains(e.target as Node)) setMega(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden) { setMega(false); trigger.focus(); }
});
const tabs = $$('[data-tab]', mega);
const showTab = (tab: HTMLElement) => {
  tabs.forEach((x) => { x.classList.toggle('is-active', x === tab); x.setAttribute('aria-pressed', String(x === tab)); });
  $$('[data-pane]', mega).forEach((p) => (p.hidden = p.dataset.pane !== tab.dataset.tab));
};
tabs.forEach((tab) => ['pointerenter', 'focus', 'click'].forEach((ev) => tab.addEventListener(ev, () => showTab(tab))));

// منوی موبایل و پنجره جستجو
const drawer = $<HTMLDialogElement>('#drawer')!;
const search = $<HTMLDialogElement>('#search')!;
const input = $<HTMLInputElement>('#search-input')!;
function open(id: string) {
  setMega(false);
  drawer.close();
  const dialog = id === 'search' ? search : drawer;
  if (!dialog.open) dialog.showModal();
  if (id === 'search') input.focus();
}
$$('[data-open]').forEach((b) => b.addEventListener('click', () => open(b.dataset.open!)));
[drawer, search].forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
});
desktop.addEventListener('change', () => drawer.close());
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); open('search'); }
});

// جستجو
const normalize = (s: string) =>
  s.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s]+/g, '');
const form = $<HTMLFormElement>('[data-search]')!;
const results = $('.search-results')!;
const index: { title: string; category: string; text: string; href: string }[] =
  JSON.parse($('#search-index')!.textContent!);
function run() {
  const q = normalize(input.value);
  const cat = String(new FormData(form).get('cat') ?? '');
  results.replaceChildren();
  results.hidden = !q && !cat;
  if (results.hidden) return;
  const found = index.filter((p) => (!cat || p.category === cat) && normalize(p.text).includes(q));
  for (const p of found.slice(0, 8)) {
    const li = document.createElement('li');
    const a = Object.assign(document.createElement('a'), { href: p.href, textContent: p.title });
    li.append(a);
    results.append(li);
  }
  if (!found.length) results.append(Object.assign(document.createElement('li'), { className: 'empty', textContent: form.dataset.empty }));
}
input.addEventListener('input', run);
form.addEventListener('change', run);
form.addEventListener('submit', (e) => { e.preventDefault(); run(); });

// «بالای صفحه» در صفحه‌ی اصلی به ابتدای سایت (لوگو) می‌رود، نه ورودی چرخان
document.querySelector('.to-top')?.addEventListener('click', (e) => {
  const team = document.getElementById('team');
  if (!team) return;
  e.preventDefault();
  team.scrollIntoView({ behavior: 'smooth' });
});

// پیام‌رسانی که هنوز آدرس کانالش ثبت نشده، «به‌زودی» نشان می‌دهد
document.querySelectorAll<HTMLButtonElement>('[data-soon]').forEach((button) => {
  const name = button.textContent!;
  button.addEventListener('click', () => {
    button.textContent = button.dataset.soon!;
    setTimeout(() => (button.textContent = name), 1500);
  });
});

// لوگو و «صفحه اصلی» وقتی در همین صفحه‌ایم: بدون بارگذاری دوباره، به بخش لوگو می‌روند
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href$="#team"]');
  const team = document.getElementById('team');
  if (!link || !team || e.button || e.metaKey || e.ctrlKey || e.shiftKey || link.pathname !== location.pathname) return;
  e.preventDefault();
  link.closest('dialog')?.close();
  team.scrollIntoView({ behavior: 'smooth' });
});

// اسکلت لودینگ پس از پایان محو شدن از DOM برداشته می‌شود تا انیمیشن‌های نادیده‌اش CPU مصرف نکنند
const skeleton = $('.skel');
if (skeleton) {
  const drop = () => {
    if (root.classList.contains('loading')) return false;
    setTimeout(() => skeleton.remove(), 500);
    return true;
  };
  if (!drop()) {
    const watcher = new MutationObserver(() => drop() && watcher.disconnect());
    watcher.observe(root, { attributeFilter: ['class'] });
  }
}
