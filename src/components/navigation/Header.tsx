import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { site } from '../../utils/data';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SearchOverlay } from './SearchOverlay';

/**
 * هدر افقی، شیشه‌ای و شناور:
 * - RTL: لوگو راست، منو وسط (کپسولی)، جست‌وجو و تم چپ
 * - هنگام اسکرول فشرده‌تر و Blur بیشتر
 * - موبایل: منوی کشویی با انیمیشن نرم، دسترسی لمس و صفحه‌کلید
 */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // بستن منوی موبایل هنگام تغییر مسیر
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // قفل اسکرول، Escape و انتقال فوکوس هنگام باز بودن منو
  useEffect(() => {
    if (!menuOpen) return;
    const panel = document.getElementById('mobile-menu');
    panel?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      menuToggleRef.current?.focus();
    };
  }, [menuOpen]);

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label={`${site.name} — صفحه اصلی`}>
            {/* placeholder متنی تا دریافت لوگوی رسمی از کارفرما */}
            <span className="brand__mark" aria-hidden="true">
              ا
            </span>
            <span className="brand__text">
              <span className="brand__fa">{site.name}</span>
              <span className="brand__en">{site.nameEn}</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="منوی اصلی">
            <ul className="main-nav__list">
              {site.nav.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`main-nav__link ${isActive(item.to) ? 'is-active' : ''}`}
                    aria-current={isActive(item.to) ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label="جست‌وجو در سایت"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={19} aria-hidden="true" />
            </button>
            <ThemeToggle />
            <button
              ref={menuToggleRef}
              type="button"
              className="icon-btn menu-toggle"
              aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* منوی موبایل — فقط هنگام باز بودن رندر می‌شود تا لایه شفاف
          روی محتوا ننشیند و لمس صفحه را مسدود نکند */}
      {menuOpen && (
        <div
          className="mobile-menu is-open"
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="منوی اصلی"
          tabIndex={-1}
        >
          <>
            <button
              type="button"
              className="mobile-menu__backdrop"
              aria-label="بستن منو"
              onClick={() => setMenuOpen(false)}
            />
            <div className="mobile-menu__panel glass--strong">
              <div className="mobile-menu__head">
                <span className="brand">
                  <span className="brand__mark" aria-hidden="true">
                    ا
                  </span>
                  <span className="brand__text">
                    <span className="brand__fa">{site.name}</span>
                    <span className="brand__en">{site.nameEn}</span>
                  </span>
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="بستن منو"
                  onClick={() => {
                    setMenuOpen(false);
                    menuToggleRef.current?.focus();
                  }}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <ul className="mobile-menu__list">
                {site.nav.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={`mobile-menu__link ${
                        isActive(item.to) ? 'is-active' : ''
                      }`}
                      aria-current={isActive(item.to) ? 'page' : undefined}
                    >
                      {item.label}
                      <span className="mobile-menu__arrow" aria-hidden="true">
                        ‹
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </>
        </div>
      )}

      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </>
  );
}
