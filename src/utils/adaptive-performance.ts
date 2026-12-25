export type APELevel = 'high' | 'balanced' | 'low' | 'extreme';

export interface APEProfile {
  level: APELevel;
  maxFps: number;
  canvasFps: number;
  pointerHz: number;
  particleScale: number;
  ribbonCount: number;
  maxDpr: number;
  motionScale: number;
  reducedMotion: boolean;
  finePointer: boolean;
  saveData: boolean;
}

type NetworkConnection = EventTarget & {
  effectiveType?: string;
  saveData?: boolean;
};

type NavigatorCapabilities = Navigator & {
  deviceMemory?: number;
  connection?: NetworkConnection;
};

type MonitorSignal =
  | { type: 'fps'; value: number }
  | { type: 'long-task'; duration: number }
  | { type: 'event-latency'; duration: number };

const LEVELS: APELevel[] = ['high', 'balanced', 'low', 'extreme'];

const PROFILES: Record<APELevel, Omit<APEProfile, 'level' | 'reducedMotion' | 'finePointer' | 'saveData'>> = {
  high:     { maxFps: 60, canvasFps: 30, pointerHz: 60, particleScale: 1,    ribbonCount: 4, maxDpr: 2,    motionScale: 1 },
  balanced: { maxFps: 45, canvasFps: 24, pointerHz: 40, particleScale: 0.78, ribbonCount: 4, maxDpr: 1.85, motionScale: 0.9 },
  low:      { maxFps: 30, canvasFps: 18, pointerHz: 24, particleScale: 0.58, ribbonCount: 3, maxDpr: 1.5,  motionScale: 0.75 },
  extreme:  { maxFps: 20, canvasFps: 12, pointerHz: 12, particleScale: 0.42, ribbonCount: 2, maxDpr: 1.25, motionScale: 0.6 },
};

export function getPerformanceProfile(
  level: APELevel,
  preferences: Partial<Pick<APEProfile, 'reducedMotion' | 'finePointer' | 'saveData'>> = {},
): APEProfile {
  return { level, ...PROFILES[level], reducedMotion: false, finePointer: false, saveData: false, ...preferences };
}

/** Estimates capability from several weak signals; no single browser value is treated as authoritative. */
export class DeviceCapabilityDetector {
  private readonly nav = navigator as NavigatorCapabilities;

  detectLevel(): APELevel {
    let score = 62;
    const cores = Number(this.nav.hardwareConcurrency);
    const memory = Number(this.nav.deviceMemory);
    const connection = this.nav.connection;

    if (Number.isFinite(cores) && cores > 0) {
      score += cores >= 8 ? 18 : cores >= 6 ? 12 : cores >= 4 ? 7 : cores >= 3 ? 1 : -18;
    }
    if (Number.isFinite(memory) && memory > 0) {
      score += memory >= 8 ? 18 : memory >= 4 ? 10 : memory >= 2 ? 0 : -18;
    }
    if (connection?.saveData) score -= 8;
    else if (connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') score -= 12;

    if (score >= 82) return 'high';
    if (score >= 62) return 'balanced';
    if (score >= 38) return 'low';
    return 'extreme';
  }

  preferences() {
    return {
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      finePointer: matchMedia('(hover: hover) and (pointer: fine)').matches,
      saveData: Boolean(this.nav.connection?.saveData),
    };
  }

  connection(): NetworkConnection | undefined {
    return this.nav.connection;
  }
}

/** Low-overhead runtime monitor: one-second FPS samples every 20 seconds, not a permanent rAF loop. */
export class PerformanceMonitor {
  private observers: PerformanceObserver[] = [];
  private sampleTimer = 0;
  private sampleFrame = 0;
  private listener?: (signal: MonitorSignal) => void;
  private readonly mobileLite = document.documentElement.classList.contains('mobile-lite');
  private get sampleDuration() { return this.mobileLite ? 300 : 1000; }
  private get sampleInterval() { return this.mobileLite ? 30000 : 20000; }

  private readonly visibilityChanged = () => {
    if (document.hidden) {
      window.clearTimeout(this.sampleTimer);
      cancelAnimationFrame(this.sampleFrame);
      this.sampleTimer = 0;
      this.sampleFrame = 0;
    } else {
      this.scheduleSample(this.mobileLite ? 10000 : 2500);
    }
  };

  start(listener: (signal: MonitorSignal) => void) {
    this.listener = listener;
    this.observePerformanceEntries();
    document.addEventListener('visibilitychange', this.visibilityChanged);
    this.scheduleSample(this.mobileLite ? 15000 : 9000);
  }

  stop() {
    window.clearTimeout(this.sampleTimer);
    cancelAnimationFrame(this.sampleFrame);
    this.observers.forEach((observer) => observer.disconnect());
    this.observers = [];
    document.removeEventListener('visibilitychange', this.visibilityChanged);
  }

  private observePerformanceEntries() {
    if (typeof PerformanceObserver === 'undefined') return;
    const supported = PerformanceObserver.supportedEntryTypes ?? [];

    if (supported.includes('longtask')) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) this.listener?.({ type: 'long-task', duration: entry.duration });
        });
        observer.observe({ type: 'longtask', buffered: true } as PerformanceObserverInit);
        this.observers.push(observer);
      } catch {
        // Long Tasks is optional and must never block the page.
      }
    }

    if (supported.includes('event')) {
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.duration >= 100) this.listener?.({ type: 'event-latency', duration: entry.duration });
          }
        });
        observer.observe({ type: 'event', buffered: true, durationThreshold: 100 } as PerformanceObserverInit);
        this.observers.push(observer);
      } catch {
        // Event Timing is not available in every browser.
      }
    }
  }

  private scheduleSample(delay: number) {
    window.clearTimeout(this.sampleTimer);
    if (document.hidden) return;
    this.sampleTimer = window.setTimeout(() => this.sampleFps(), delay);
  }

  private sampleFps() {
    if (document.hidden) return this.scheduleSample(this.sampleInterval);
    let frames = 0;
    let startedAt = 0;
    const tick = (now: number) => {
      if (document.hidden) {
        this.sampleFrame = 0;
        return this.scheduleSample(this.sampleInterval);
      }
      if (!startedAt) startedAt = now;
      frames += 1;
      const elapsed = now - startedAt;
      if (elapsed >= this.sampleDuration) {
        this.listener?.({ type: 'fps', value: frames * 1000 / elapsed });
        this.sampleFrame = 0;
        this.scheduleSample(this.sampleInterval);
      } else {
        this.sampleFrame = requestAnimationFrame(tick);
      }
    };
    this.sampleFrame = requestAnimationFrame(tick);
  }
}

/** Central policy engine: conservative hardware baseline + local runtime feedback. */
export class AdaptivePerformanceEngine {
  private readonly detector = new DeviceCapabilityDetector();
  private readonly monitor = new PerformanceMonitor();
  private baseIndex = 1;
  private currentIndex = 1;
  private lastFps: number | null = null;
  private lowWindows = 0;
  private healthyWindows = 0;
  private lastChange = -Infinity;
  private started = false;
  private evaluationTimer = 0;
  private longTasks: number[] = [];
  private slowEvents: number[] = [];
  private connection?: NetworkConnection;

  private readonly connectionChanged = () => {
    const nextBase = LEVELS.indexOf(this.detector.detectLevel());
    this.baseIndex = nextBase;
    if (nextBase > this.currentIndex) {
      this.currentIndex = nextBase;
      this.applyProfile();
    }
  };

  start() {
    if (this.started) return;
    this.started = true;
    this.baseIndex = LEVELS.indexOf(this.detector.detectLevel());
    this.currentIndex = this.baseIndex;
    this.connection = this.detector.connection();
    this.connection?.addEventListener('change', this.connectionChanged);
    this.applyProfile();
    this.monitor.start((signal) => this.receive(signal));
  }

  stop = () => {
    this.monitor.stop();
    this.connection?.removeEventListener('change', this.connectionChanged);
    window.clearTimeout(this.evaluationTimer);
    this.started = false;
  };

  private receive(signal: MonitorSignal) {
    const now = performance.now();
    if (signal.type === 'fps') {
      this.lastFps = signal.value;
      this.evaluate(now);
      return;
    }
    if (signal.type === 'long-task' && signal.duration >= 80) this.longTasks.push(now);
    if (signal.type === 'event-latency' && signal.duration >= 200) this.slowEvents.push(now);
    window.clearTimeout(this.evaluationTimer);
    this.evaluationTimer = window.setTimeout(() => this.evaluate(performance.now()), 900);
  }

  private evaluate(now: number) {
    if (document.hidden) return;
    this.longTasks = this.longTasks.filter((time) => now - time < 20000);
    this.slowEvents = this.slowEvents.filter((time) => now - time < 20000);

    const taskPressure = this.longTasks.length;
    const inputPressure = this.slowEvents.length;
    const severe = (this.lastFps !== null && this.lastFps < 30) || taskPressure >= 3 || inputPressure >= 2;
    const slow = (this.lastFps !== null && this.lastFps < 42) || taskPressure >= 2 || inputPressure >= 1;

    this.lowWindows = severe ? 2 : slow ? this.lowWindows + 1 : 0;
    if (this.lowWindows >= 2 && this.currentIndex < LEVELS.length - 1 && now - this.lastChange >= 15000) {
      this.currentIndex += 1;
      this.healthyWindows = 0;
      this.lastChange = now;
      this.applyProfile();
      return;
    }

    const healthy = this.lastFps !== null && this.lastFps >= 54 && taskPressure === 0 && inputPressure === 0;
    this.healthyWindows = healthy ? this.healthyWindows + 1 : 0;
    if (this.healthyWindows >= 3 && this.currentIndex > this.baseIndex && now - this.lastChange >= 45000) {
      this.currentIndex -= 1;
      this.healthyWindows = 0;
      this.lastChange = now;
      this.applyProfile();
    }
  }

  private applyProfile() {
    const level = LEVELS[this.currentIndex];
    const profile = getPerformanceProfile(level, this.detector.preferences());
    const root = document.documentElement;
    root.dataset.apeLevel = level;
    root.style.setProperty('--ape-motion-scale', String(profile.motionScale));
    window.dispatchEvent(new CustomEvent<APEProfile>('ape:profilechange', { detail: profile }));
  }
}
