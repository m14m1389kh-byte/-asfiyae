// رسم پس‌زمینه‌ی تور نقطه‌ای: شناور مثل سطح آب، فنری به جای خود برمی‌گردد و از موس فاصله می‌گیرد.
// این کد هم در Web Worker و هم (برای مرورگرهای قدیمی) در صفحه اجرا می‌شود.
const RIBBONS = [
  { y: 0.18, amp: 70, wave: 0.0042, speed: 0.16, thick: 34, tilt: 0.16 },
  { y: 0.46, amp: 95, wave: 0.0031, speed: -0.12, thick: 52, tilt: -0.2 },
  { y: 0.72, amp: 60, wave: 0.0052, speed: 0.2, thick: 28, tilt: 0.1 },
  { y: 0.92, amp: 80, wave: 0.0036, speed: -0.15, thick: 40, tilt: -0.12 },
];
const RADIUS = 170;
// حرکت‌ها آرام‌اند؛ ۳۰ فریم در ثانیه کافی است و کار رسم را نصف می‌کند
const FRAME_MS = 1000 / 30;

type Point = { x: number; y: number; ox: number; oy: number; vx: number; vy: number; px: number; py: number; near: number };
type Surface = HTMLCanvasElement | OffscreenCanvas;
type Context = CanvasRenderingContext2D;

export type NetMessage =
  | { type: 'size'; width: number; height: number; dpr: number }
  | { type: 'theme'; color: string; dark: boolean }
  | { type: 'mouse'; x: number; y: number }
  | { type: 'run'; still: boolean; paused: boolean }
  | { type: 'quality'; particleScale: number; maxFps: number; ribbonCount: number };

export function createNet(canvas: Surface, sharp: Surface, holo: Surface) {
  const g = canvas.getContext('2d') as Context;
  // لایه‌ی واضح: فقط اطراف موس، روی تور مات
  const f = sharp.getContext('2d') as Context;
  // رگه‌های هولوگرامی شناور پشت تور
  const out = holo.getContext('2d') as Context;
  // اگر بوم بلور داشته باشد، رگه‌ها داخل خود بوم (با وضوح کم) محو می‌شوند؛ وگرنه فیلتر CSS می‌ماند
  const scratch: Surface | null = !('filter' in out) ? null
    : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
  const h = scratch ? (scratch.getContext('2d') as Context) : out;
  const aim = { x: 0, y: 0, k: 0 };
  let points: Point[] = [];
  let cols = 0, rows = 0, width = 0, height = 0, frame = 0, last = 0;
  let color = '';
  let particleScale = 1;
  let ribbonCount = RIBBONS.length;
  let frameMs = FRAME_MS;
  let dark = false, still = false, lit = false;
  const mouse = { x: -1e4, y: -1e4 };

  function build(w: number, ht: number, dpr: number) {
    width = w;
    height = ht;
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
    if (scratch) {
      scratch.width = holo.width;
      scratch.height = holo.height;
      h.setTransform(0.15, 0, 0, 0.15, 0, 0);
    }
    const baseGap = width < 640 ? 36 : 46;
    const gap = Math.round(baseGap / Math.sqrt(particleScale));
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
    const on = mouse.x > -1e3 && !still ? 1 : 0;
    if (on) {
      if (aim.k < 0.02) { aim.x = mouse.x; aim.y = mouse.y; }
      aim.x += (mouse.x - aim.x) * 0.06 * step;
      aim.y += (mouse.y - aim.y) * 0.06 * step;
    }
    aim.k += (on - aim.k) * 0.04 * step;

    h.clearRect(0, 0, width, height);
    h.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (let n = 0; n < ribbonCount; n++) {
      const r = RIBBONS[n];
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
      const trace = (pts: [number, number][], back = false) => {
        if (back) {
          for (let i = pts.length - 1; i >= 0; i--) {
            const [x, y] = pts[i];
            h.lineTo(x, y);
          }
        } else {
          for (const [x, y] of pts) h.lineTo(x, y);
        }
      };
      // بدنه‌ی نیمه‌شفاف
      h.fillStyle = h.strokeStyle = fill;
      h.globalAlpha = dark ? 0.112 : 0.14;
      h.beginPath();
      trace(line(-1));
      trace(line(1), true);
      h.fill();
      // رشته‌های نازک
      h.lineWidth = 10;
      for (let s = -2; s <= 2; s++) {
        h.globalAlpha = (dark ? 0.294 : 0.35) - Math.abs(s) * 0.063;
        h.beginPath();
        trace(line(s / 2));
        h.stroke();
      }
    }
    if (scratch && holo.width && holo.height) {
      out.clearRect(0, 0, holo.width, holo.height);
      out.filter = `blur(${42 * 0.15}px)`; // معادل بلور ۴۲ پیکسلی روی صفحه
      out.drawImage(scratch, 0, 0);
    }
  }

  function draw(time: number) {
    const t = still ? 0 : time / 1000;
    const step = Math.min((time - last) / 16.7, 2) || 1;
    last = time;
    const moving = !still;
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

    g.globalAlpha = 0.063;
    g.beginPath();
    for (let i = 0; i < points.length; i++) link(g, i);
    g.stroke();

    g.globalAlpha = 0.126;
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
      f.globalAlpha = p.near * 0.14;
      f.beginPath();
      link(f, i);
      f.stroke();
      f.globalAlpha = p.near * 0.245;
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
    // دو میلی‌ثانیه رواداری تا نوسان زمان‌بندی فریمی را نیندازد
    if (time - last >= frameMs - 2) draw(time);
    frame = requestAnimationFrame(loop);
  }

  return (message: NetMessage) => {
    if (message.type === 'size') build(message.width, message.height, message.dpr);
    else if (message.type === 'mouse') { mouse.x = message.x; mouse.y = message.y; }
    else if (message.type === 'theme') {
      color = message.color;
      dark = message.dark;
      if (width) draw(last);
    } else if (message.type === 'quality') {
      particleScale = Math.max(0.35, Math.min(1, message.particleScale));
      ribbonCount = Math.max(1, Math.min(RIBBONS.length, Math.round(message.ribbonCount)));
      frameMs = 1000 / Math.max(10, Math.min(60, message.maxFps));
    } else {
      still = message.still;
      cancelAnimationFrame(frame);
      if (still || message.paused) draw(last);
      else frame = requestAnimationFrame(loop);
    }
  };
}
