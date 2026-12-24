// پس‌زمینه‌ی تور نقطه‌ای: شناور مثل سطح آب، فنری به جای خود برمی‌گردد و از موس فاصله می‌گیرد
const canvas = document.querySelector<HTMLCanvasElement>('.net-bg')!;
const g = canvas.getContext('2d')!;
// لایه‌ی واضح: فقط اطراف موس، روی تور مات
const sharp = document.querySelector<HTMLCanvasElement>('.net-focus')!;
const f = sharp.getContext('2d')!;
// رگه‌های هولوگرامی شناور پشت تور
const holo = document.querySelector<HTMLCanvasElement>('.net-holo')!;
const h = holo.getContext('2d')!;
const RIBBONS = [
  { y: 0.18, amp: 70, wave: 0.0042, speed: 0.16, thick: 34, tilt: 0.16 },
  { y: 0.46, amp: 95, wave: 0.0031, speed: -0.12, thick: 52, tilt: -0.2 },
  { y: 0.72, amp: 60, wave: 0.0052, speed: 0.2, thick: 28, tilt: 0.1 },
  { y: 0.92, amp: 80, wave: 0.0036, speed: -0.15, thick: 40, tilt: -0.12 },
];
const aim = { x: 0, y: 0, k: 0 };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const RADIUS = 170;

type Point = { x: number; y: number; ox: number; oy: number; vx: number; vy: number; px: number; py: number; near: number };
let points: Point[] = [];
let cols = 0, rows = 0, width = 0, height = 0, frame = 0, last = 0;
let color = '';
let lit = false;
const mouse = { x: -1e4, y: -1e4 };

function build() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio, 2);
  // تور مات با نیمی از وضوح رسم می‌شود تا بلر سبک‌تر باشد
  canvas.width = width * 0.5;
  canvas.height = height * 0.5;
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  sharp.width = width * dpr;
  sharp.height = height * dpr;
  f.setTransform(dpr, 0, 0, dpr, 0, 0);
  holo.width = width * 0.15;
  holo.height = height * 0.15;
  h.setTransform(0.15, 0, 0, 0.15, 0, 0);
  const gap = width < 640 ? 36 : 46;
  cols = Math.ceil(width / gap) + 3;
  rows = Math.ceil(height / gap) + 3;
  points = Array.from({ length: cols * rows }, (_, i) => {
    const x = ((i % cols) - 1) * gap;
    const y = (Math.floor(i / cols) - 1) * gap;
    return { x, y, ox: 0, oy: 0, vx: 0, vy: 0, px: x, py: y, near: 0 };
  });
  draw(last);
}

function ribbons(t: number, step: number) {
  // رگه‌ها با تأخیر نرم به سمت موس خم می‌شوند
  const on = mouse.x > -1e3 && !still.matches ? 1 : 0;
  if (on) {
    if (aim.k < 0.02) { aim.x = mouse.x; aim.y = mouse.y; }
    aim.x += (mouse.x - aim.x) * 0.06 * step;
    aim.y += (mouse.y - aim.y) * 0.06 * step;
  }
  aim.k += (on - aim.k) * 0.04 * step;

  const dark = document.documentElement.dataset.theme === 'dark';
  h.clearRect(0, 0, width, height);
  h.globalCompositeOperation = dark ? 'lighter' : 'source-over';
  RIBBONS.forEach((r, n) => {
    const shift = Math.sin(t * 0.25 + n * 1.7) * 0.18;
    const fill = h.createLinearGradient(0, 0, width, height * 0.4);
    const stops = dark ? ['#1d4ed8', '#3b82f6', '#22d3ee', '#6366f1', '#1e40af'] : ['#172554', '#1e40af', '#0891b2', '#3730a3', '#1e3a8a'];
    stops.forEach((c, i) => fill.addColorStop(Math.min(1, Math.max(0, i / 4 + (i > 0 && i < 4 ? shift : 0))), c));
    // بخش مشترک رشته‌ها (موج و میزان کشش موس) برای هر نقطه یک بار حساب می‌شود
    const base: { x: number; y: number; twist: number; near: number }[] = [];
    for (let x = -40; x <= width + 40; x += 24) {
      const phase = x * r.wave + t * r.speed * 5 + n * 2.1;
      base.push({
        x,
        y: height * r.y + (x - width / 2) * r.tilt + Math.sin(phase) * r.amp + Math.sin(phase * 2.3 - t * 0.4) * r.amp * 0.25,
        twist: Math.sin(phase * 0.8 + t * 0.5), // پیچش رشته‌ها
        near: Math.exp(-((x - aim.x) ** 2) / (2 * 190 ** 2)) * aim.k,
      });
    }
    const line = (strand: number) =>
      base.map(({ x, y: center, twist, near }): [number, number] => {
        const y = center + strand * r.thick * twist;
        const pull = Math.max(0, 1 - Math.abs(aim.y - y) / 420);
        return [x, y + (aim.y - y) * near * pull * 0.6];
      });
    const trace = (pts: [number, number][], back = false) =>
      (back ? [...pts].reverse() : pts).forEach(([x, y]) => h.lineTo(x, y));
    // بدنه‌ی نیمه‌شفاف
    h.fillStyle = h.strokeStyle = fill;
    h.globalAlpha = dark ? 0.16 : 0.2;
    h.beginPath();
    trace(line(-1));
    trace(line(1), true);
    h.fill();
    // رشته‌های نازک
    h.lineWidth = 10;
    for (let s = -2; s <= 2; s++) {
      h.globalAlpha = (dark ? 0.42 : 0.5) - Math.abs(s) * 0.09;
      h.beginPath();
      trace(line(s / 2));
      h.stroke();
    }
  });
}

function draw(time: number) {
  const t = time / 1000;
  const step = Math.min((time - last) / 16.7, 2) || 1;
  last = time;
  const moving = !still.matches;
  ribbons(t, step);

  for (const p of points) {
    // موج‌های آرام
    const wx = moving ? Math.sin(p.y * 0.013 + t * 0.6) * 2.5 + Math.sin((p.x + p.y) * 0.007 - t * 0.4) * 1.5 : 0;
    const wy = moving ? Math.sin(p.x * 0.015 + t * 0.7) * 3 + Math.cos(p.y * 0.011 + t * 0.45) * 2 : 0;
    const dx = p.x + wx - mouse.x;
    const dy = p.y + wy - mouse.y;
    const d = Math.hypot(dx, dy);
    p.near = moving && d < RADIUS ? 1 - d / RADIUS : 0;
    const push = p.near * p.near * 24;
    const tx = d ? (dx / d) * push : 0;
    const ty = d ? (dy / d) * push : 0;
    // فنر
    p.vx = (p.vx + (tx - p.ox) * 0.06 * step) * Math.pow(0.86, step);
    p.vy = (p.vy + (ty - p.oy) * 0.06 * step) * Math.pow(0.86, step);
    p.ox += p.vx * step;
    p.oy += p.vy * step;
    p.px = p.x + wx + p.ox;
    p.py = p.y + wy + p.oy;
  }

  g.clearRect(0, 0, width, height);
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = 1.4;

  g.globalAlpha = 0.09;
  g.beginPath();
  for (let i = 0; i < points.length; i++) link(g, i);
  g.stroke();

  g.globalAlpha = 0.18;
  g.beginPath();
  for (const p of points) {
    g.moveTo(p.px + 1.5, p.py);
    g.arc(p.px, p.py, 1.5, 0, Math.PI * 2);
  }
  g.fill();

  // روشن‌تر شدن اطراف موس؛ لایه‌ی خالی دوباره پاک نمی‌شود
  if (lit) { f.clearRect(0, 0, width, height); lit = false; }
  f.strokeStyle = f.fillStyle = color;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (!p.near) continue;
    lit = true;
    f.globalAlpha = p.near * 0.2;
    f.beginPath();
    link(f, i);
    f.stroke();
    f.globalAlpha = p.near * 0.35;
    f.beginPath();
    f.arc(p.px, p.py, 1.5 + p.near, 0, Math.PI * 2);
    f.fill();
  }
}

// خط‌های هر نقطه به همسایه‌ی راست و پایین، بدون ساخت آرایه‌ی تازه در هر فریم
function link(c: CanvasRenderingContext2D, i: number) {
  const p = points[i];
  const right = (i + 1) % cols ? points[i + 1] : undefined;
  const below = points[i + cols];
  if (right) { c.moveTo(p.px, p.py); c.lineTo(right.px, right.py); }
  if (below) { c.moveTo(p.px, p.py); c.lineTo(below.px, below.py); }
}

function loop(time: number) {
  draw(time);
  frame = requestAnimationFrame(loop);
}
function start() {
  cancelAnimationFrame(frame);
  if (still.matches || document.hidden) draw(last);
  else frame = requestAnimationFrame(loop);
}
function paint() {
  color = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
  draw(last);
}

const move = (x: number, y: number) => { mouse.x = x; mouse.y = y; };
const leave = () => move(-1e4, -1e4);
addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
addEventListener('touchmove', (e) => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
addEventListener('touchend', leave, { passive: true });
addEventListener('pointerout', (e) => !e.relatedTarget && leave());
addEventListener('resize', () => (canvas.clientWidth !== width || canvas.clientHeight !== height) && build());
document.addEventListener('visibilitychange', start);
still.addEventListener('change', start);
new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['data-theme'] });

color = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
build();
start();
