import { AdaptivePerformanceEngine } from '../utils/adaptive-performance';

const root = document.documentElement;
const engine = new AdaptivePerformanceEngine();
engine.start();

const syncVisibility = () => root.classList.toggle('ape-hidden', document.hidden);
document.addEventListener('visibilitychange', syncVisibility, { passive: true });
syncVisibility();

// Pause decorative CSS timelines outside the viewport, never the site's functional interactions.
if ('IntersectionObserver' in window) {
  // Observe major content regions and animated components across the whole document.
  // The existing CSS rule pauses decorative timelines for an offscreen target and its descendants.
  const targets = document.querySelectorAll<HTMLElement>(
    'main > section, main section, main .team, main .lab, .team-logo, .lab-hint, .soc-card, .ab-card, .ab-nums li, .contact-card, .cta-band, .ftr',
  );
  const offscreen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      (entry.target as HTMLElement).classList.toggle('ape-offscreen', !entry.isIntersecting);
    }
  }, { rootMargin: '96px 0px' });
  targets.forEach((target) => offscreen.observe(target));
}

window.addEventListener('pagehide', () => engine.stop(), { once: true });
window.addEventListener('pageshow', (event) => {
  if (event.persisted) engine.start();
});
