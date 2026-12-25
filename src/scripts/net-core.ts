// رسم پس‌زمینه‌ی تور نقطه‌ای: شناور مثل سطح آب، فنری به جای خود برمی‌گردد و از موس فاصله می‌گیرد.
// این کد هم در Web Worker و هم (برای مرورگرهای قدیمی) در صفحه اجرا می‌شود.
const RIBBONS = [
  { y: 0.18, amp: 70, wave: 0.0042, speed: 0.16, thick: 34, tilt: 0.16 },
  { y: 0.46, amp: 95, wave: 0.0031, speed: -0.12, thick: 52, tilt: -0.2 },
  { y: 0.72, amp: 60, wave: 0.0052, speed: 0.2, thick: 28, tilt: 0.1 },
  { y: 0.92, amp: 80, wave: 0.0036, speed: -0.15, thick: 40, tilt: -0.12 },
];
// حرکت‌ها آرام‌اند؛ ۳۰ فریم در ثانیه کافی است و کار رسم را نصف می‌کند
const FRAME_MS = 1000 / 30;

type Point = { x: number; y: number; px: number; py: number };
type Surface = HTMLCanvasElement | OffscreenCanvas;
type Context = CanvasRenderingContext2D;

export type NetMessage =
  | { type: 'size'; width: number; height: number; dpr: number }
  | { type: 'theme'; color: string; dark: boolean }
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
  let points: Point[] = [];
  let ribbonBases: { x: number; y: number; twist: number }[][] = RIBBONS.map(() => []);
  let cols = 0, rows = 0, width = 0, height = 0, frame = 0, last = 0;
  let color = '';
  let particleScale = 1;
  let ribbonCount = RIBBONS.length;
  let frameMs = FRAME_MS;
  let dark = false, still = false;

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
    // Reuse ribbon sample buffers between frames to avoid allocating hundreds of
    // short-lived coordinate arrays during every background animation frame.
    ribbonBases = RIBBONS.map(() => {
      const samples: { x: number; y: number; twist: number }[] = [];
      for (let x = -40; x <= width + 40; x += 24) samples.push({ x, y: 0, twist: 0 });
      return samples;
    });
    const baseGap = width < 640 ? 36 : 46;
    const gap = Math.round(baseGap / Math.sqrt(particleScale));
    cols = Math.ceil(width / gap) + 3;
    rows = Math.ceil(height / gap) + 3;
    points = Array.from({ length: cols * rows }, (_, i) => {
      const x = ((i % cols) - 1) * gap;
      const y = (Math.floor(i / cols) - 1) * gap;
      return { x, y, px: x, py: y };
    });
    f.clearRect(0, 0, width, height);
    draw(last);
  }

  const LIGHT_STOPS = ['#172554', '#1e40af', '#0891b2', '#3730a3', '#1e3a8a'];
  const DARK_STOPS = ['#1d4ed8', '#3b82f6', '#22d3ee', '#6366f1', '#1e40af'];

  function traceRibbon(base: { x: number; y: number; twist: number }[], strand: number, thick: number, reverse = false) {
    if (reverse) {
      for (let i = base.length - 1; i >= 0; i--) {
        const p = base[i];
        h.lineTo(p.x, p.y + strand * thick * p.twist);
      }
    } else {
      for (let i = 0; i < base.length; i++) {
        const p = base[i];
        h.lineTo(p.x, p.y + strand * thick * p.twist);
      }
    }
  }

  function ribbons(t: number) {
    h.clearRect(0, 0, width, height);
    h.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    const stops = dark ? DARK_STOPS : LIGHT_STOPS;

    for (let n = 0; n < ribbonCount; n++) {
      const r = RIBBONS[n];
      const shift = Math.sin(t * 0.25 + n * 1.7) * 0.18;
      const fill = h.createLinearGradient(0, 0, width, height * 0.4);
      for (let i = 0; i < stops.length; i++) {
        const offset = i / 4 + (i > 0 && i < 4 ? shift : 0);
        fill.addColorStop(Math.min(1, Math.max(0, offset)), stops[i]);
      }

      // Update preallocated samples in place; the wave equations and timing stay unchanged.
      const base = ribbonBases[n];
      for (let i = 0; i < base.length; i++) {
        const p = base[i];
        const phase = p.x * r.wave + t * r.speed * 5 + n * 2.1;
        p.y = height * r.y + (p.x - width / 2) * r.tilt
          + Math.sin(phase) * r.amp
          + Math.sin(phase * 2.3 - t * 0.4) * r.amp * 0.25;
        p.twist = Math.sin(phase * 0.8 + t * 0.5);
      }

      h.fillStyle = h.strokeStyle = fill;
      h.globalAlpha = dark ? 0.112 : 0.14;
      h.beginPath();
      traceRibbon(base, -1, r.thick);
      traceRibbon(base, 1, r.thick, true);
      h.fill();

      h.lineWidth = 10;
      for (let s = -2; s <= 2; s++) {
        h.globalAlpha = (dark ? 0.294 : 0.35) - Math.abs(s) * 0.063;
        h.beginPath();
        traceRibbon(base, s / 2, r.thick);
        h.stroke();
      }
    }

    if (scratch && holo.width && holo.height) {
      out.clearRect(0, 0, holo.width, holo.height);
      out.filter = `blur(${42 * 0.15}px)`;
      out.drawImage(scratch, 0, 0);
    }
  }

  function draw(time: number) {
    const t = still ? 0 : time / 1000;
    last = time;
    const moving = !still;
    ribbons(t);

    for (const p of points) {
      // موج‌های آرام
      const wx = moving ? Math.sin(p.y * 0.013 + t * 0.6) * 2.5 + Math.sin((p.x + p.y) * 0.007 - t * 0.4) * 1.5 : 0;
      const wy = moving ? Math.sin(p.x * 0.015 + t * 0.7) * 3 + Math.cos(p.y * 0.011 + t * 0.45) * 2 : 0;
      // حرکت مستقل نقاط؛ بدون نیروی خارجی یا ورودی نشانگر
      p.px = p.x + wx;
      p.py = p.y + wy;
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
