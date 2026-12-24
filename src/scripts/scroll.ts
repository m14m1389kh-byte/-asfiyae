// اسکرول نرم با سقف سرعت (چرخ موس و تاچ‌پد)؛ تا با یک حرکت تند از روی صفحه رد نشویم و محتوا فرصت نمایش داشته باشد.
// لمس گوشی، صفحه‌کلید و نوار اسکرول همان رفتار خود مرورگر را دارند.
const MAX_SPEED = 1300; // پیکسل در ثانیه
const MAX_LEAD = 420; // بیشترین فاصله‌ی مقصد از جای فعلی، تا بعد از رها کردن زیاد ادامه ندهد
const EASE = 6; // هر چه کمتر، نرم‌تر

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let target = 0, position = 0, expected = 0, frame = 0, last = 0;

const stop = () => {
  cancelAnimationFrame(frame);
  frame = 0;
};

function step(now: number) {
  // اگر چیز دیگری صفحه را جابه‌جا کرده (دکمه، لینک، نوار اسکرول) کنار می‌کشیم
  if (Math.abs(scrollY - expected) > 2) return stop();
  const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1);
  last = now;
  const left = target - position;
  const limit = MAX_SPEED * dt;
  const move = Math.max(-limit, Math.min(limit, left * (1 - Math.exp(-EASE * dt))));
  position = Math.abs(left) < 1 ? target : position + move;
  scrollTo({ top: position, behavior: 'instant' });
  expected = scrollY;
  if (position === target) stop();
  else frame = requestAnimationFrame(step);
}

// بخشی که خودش اسکرول دارد (منو، نتایج جستجو) به حال خود می‌ماند
function scrollsItself(element: Element | null) {
  for (; element && element !== root && element !== document.body; element = element.parentElement) {
    if (element.tagName === 'DIALOG') return true;
    if (element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY)) return true;
  }
  return false;
}

addEventListener('wheel', (e) => {
  if (reduced.matches || e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (scrollsItself(e.target as Element)) return;
  e.preventDefault();
  if (root.classList.contains('loading')) return; // تا پایان لودینگ اسکرول نمی‌شود
  if (!frame) target = position = expected = scrollY;
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  const bottom = root.scrollHeight - innerHeight;
  target = Math.max(0, Math.min(bottom, position + MAX_LEAD, Math.max(position - MAX_LEAD, target + e.deltaY * unit)));
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
}, { passive: false });

addEventListener('pointerdown', stop, { passive: true });
addEventListener('keydown', stop);
