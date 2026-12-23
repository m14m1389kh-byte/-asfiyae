import { useEffect, useRef, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { Header } from './components/navigation/Header';
import { Footer } from './components/layout/Footer';
import { ParticleField } from './components/particles/ParticleField';
import { Home } from './pages/Home';
import { Works } from './pages/Works';
import { WorkDetail } from './pages/WorkDetail';
import { BehindScenes } from './pages/BehindScenes';
import { BehindSceneDetail } from './pages/BehindSceneDetail';
import { About } from './pages/About';
import { Collaborate } from './pages/Collaborate';
import { Contact } from './pages/Contact';
import { NotFound } from './pages/NotFound';
import { site } from './utils/data';

/**
 * مسیریابی مبتنی بر hash (HashRouter):
 * انتخاب آگاهانه برای GitHub Pages — مستقیم‌بازشدن و refresh هر صفحه
 * بدون 404 و بدون ترفندهای سمت سرور کار می‌کند. توضیح کامل در README.
 */

/** اسکرول به بالا هنگام تغییر مسیر (بدون مداخله در اسکرول کاربر هنگام فیلتر) */
function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

/** بنر صریح «محتوا پیش‌نمایش» تا زمان جایگزینی محتوای واقعی.
 *  ارتفاع بنر در متغیر --notice-h ثبت می‌شود تا هدر و محتوا جابه‌جا نشوند. */
function PlaceholderNotice() {
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const visible = site.contentIsPlaceholder && !dismissed;

  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.removeProperty('--notice-h');
      return;
    }
    const el = ref.current;
    if (!el) return;
    const apply = () => root.style.setProperty('--notice-h', `${el.offsetHeight}px`);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--notice-h');
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div ref={ref} className="notice-bar" role="status">
      {site.placeholderNotice}
      <button
        type="button"
        className="notice-bar__close"
        aria-label="بستن اطلاعیه"
        onClick={() => setDismissed(true)}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

/** لینک پرش به محتوای اصلی (دسترس‌پذیری) */
function SkipLink() {
  return (
    <a href="#main-content" className="skip-link">
      پرش به محتوای اصلی
    </a>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollManager />
      <ParticleField />
      <SkipLink />
      <PlaceholderNotice />
      <Header />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/works" element={<Works />} />
          <Route path="/works/:slug" element={<WorkDetail />} />
          <Route path="/behind-scenes" element={<BehindScenes />} />
          <Route path="/behind-scenes/:slug" element={<BehindSceneDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/collaborate" element={<Collaborate />} />
          <Route path="/contact" element={<Contact />} />
          {/* 404 داخلی؛ فایل dist/404.html نیز برای مسیرهای بدون hash طراحی شده است */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </HashRouter>
  );
}
