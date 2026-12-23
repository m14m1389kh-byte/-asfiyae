import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'asfiyae-particles';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number; // 0 = آبی روشن، 1 = سفید، 2 = آبی ملایم
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getStoredEnabled(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'off') return false;
    if (stored === 'on') return true;
  } catch {
    /* نادیده */
  }
  return true;
}

/**
 * پس‌زمینه ذرات شناور تعاملی (Canvas 2D):
 * - دسکتاپ: جذب/دفع ملایم موس + خطوط اتصال نقاط نزدیک
 * - موبایل: تعداد کمتر، حرکت خودکار سبک، بدون مصرف بیش از حد
 * - توقف در تب غیرفعال، احترام به prefers-reduced-motion
 * - pointer-events: none تا تعامل با محتوا قطع نشود
 */
export function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [userEnabled, setUserEnabled] = useState(getStoredEnabled);
  const enabledRef = useRef(userEnabled);
  enabledRef.current = userEnabled;

  // ذخیره ترجیح کاربر
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, userEnabled ? 'on' : 'off');
    } catch {
      /* نادیده */
    }
  }, [userEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    const lowPower =
      isCoarse ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      (deviceMemory ?? 8) <= 4;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let rafId = 0;
    let running = false;
    let lastTs = 0;

    // موقعیت موس (مرکز صفحه در ابتدا)
    const pointer = { x: -9999, y: -9999, active: false };

    const countForArea = () => {
      const area = width * height;
      let base = Math.floor(area / (lowPower ? 26000 : 16000));
      if (lowPower) base = Math.min(base, 34);
      else base = Math.min(base, 90);
      return Math.max(18, base);
    };

    const spawn = (): Particle => {
      const speed = lowPower ? 0.12 : 0.22;
      const hueRoll = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        r: Math.random() * 1.7 + 0.7,
        hue: hueRoll < 0.55 ? 0 : hueRoll < 0.8 ? 1 : 2,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = countForArea();
      if (particles.length > target) {
        particles = particles.slice(0, target);
      } else {
        while (particles.length < target) particles.push(spawn());
      }
    };

    const colors = (p: Particle, alpha: number): string => {
      if (p.hue === 1) return `rgba(255, 255, 255, ${alpha})`;
      if (p.hue === 2) return `rgba(140, 205, 245, ${alpha})`;
      return `rgba(85, 185, 245, ${alpha})`;
    };

    const step = (ts: number) => {
      rafId = requestAnimationFrame(step);
      if (!running) return;
      // محدود کردن نرخ در تب‌های پس‌زمینه‌ای ضعیف
      const delta = ts - lastTs;
      if (delta < 16) return;
      lastTs = ts;

      if (!enabledRef.current || prefersReducedMotion()) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const linkDist = lowPower ? 90 : 120;
      const linkDistSq = linkDist * linkDist;

      for (const p of particles) {
        // جذب/دفع ملایم موس (فقط دسکتاپ با موس)
        if (pointer.active && !isCoarse) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 22000 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 150) * 0.045;
            // دفع بسیار ملایم تا مسیر تغییر کند نه اینکه پریده شود
            p.vx -= (dx / dist) * force;
            p.vy -= (dy / dist) * force;
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        // محدود کردن سرعت
        const speed = Math.hypot(p.vx, p.vy);
        const maxSpeed = lowPower ? 0.25 : 0.45;
        if (speed > maxSpeed) {
          p.vx = (p.vx / speed) * maxSpeed;
          p.vy = (p.vy / speed) * maxSpeed;
        }

        // لبه‌ها — بازگشت نرم
        if (p.x < -8) p.x = width + 8;
        else if (p.x > width + 8) p.x = -8;
        if (p.y < -8) p.y = height + 8;
        else if (p.y > height + 8) p.y = -8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = colors(p, 0.55);
        ctx.fill();
      }

      // خطوط اتصال نقاط نزدیک
      if (!lowPower) {
        ctx.lineWidth = 0.6;
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i];
          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < linkDistSq) {
              const alpha = (1 - Math.sqrt(distSq) / linkDist) * 0.16;
              ctx.strokeStyle = `rgba(85, 185, 245, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onVisibility = () => {
      running = document.visibilityState === 'visible';
      if (running) lastTs = 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(document.body);
    resize();

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    running = true;
    rafId = requestAnimationFrame(step);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const toggle = () => setUserEnabled((v) => !v);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="particle-canvas"
        aria-hidden="true"
        data-enabled={userEnabled ? 'true' : 'false'}
        style={{ display: userEnabled ? 'block' : 'none' }}
      />
      <ParticlesToggle enabled={userEnabled} onToggle={toggle} />
    </>
  );
}

function ParticlesToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  // این دکمه داخل فوتر رندر می‌شود؛ از طریق رویداد سراسری هماهنگ می‌شود
  useEffect(() => {
    const handler = () => onToggle();
    window.addEventListener('asfiyae:toggle-particles', handler);
    return () => window.removeEventListener('asfiyae:toggle-particles', handler);
  }, [onToggle]);

  // افکت تزئینی است؛ کلید اصلی در فوتر قرار دارد
  void enabled;
  return null;
}
