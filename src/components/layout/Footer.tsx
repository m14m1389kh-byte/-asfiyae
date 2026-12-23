import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { getEnabledSocials, site } from '../../utils/data';
import { SocialIcon } from '../ui/SocialIcon';

/**
 * فوتر: برند، لینک صفحات، شبکه‌های اجتماعی فعال، کپی‌رایت
 * و کلید خاموش/روشن کردن افکت ذرات پس‌زمینه.
 */
export function Footer() {
  const socials = getEnabledSocials();

  const toggleParticles = () => {
    window.dispatchEvent(new Event('asfiyae:toggle-particles'));
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__inner">
          <div>
            <span className="brand">
              <span className="brand__mark" aria-hidden="true">
                ا
              </span>
              <span className="brand__text">
                <span className="brand__fa">{site.name}</span>
                <span className="brand__en">{site.nameEn}</span>
              </span>
            </span>
            <p className="site-footer__about">{site.description}</p>
          </div>

          <nav aria-label="پیوندهای فوتر">
            <h2 className="footer-col__title">صفحه‌ها</h2>
            <ul className="footer-col__links">
              {site.nav.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="footer-col__title">شبکه‌های اجتماعی</h2>
            {socials.length > 0 ? (
              <div className="footer-socials">
                {socials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <SocialIcon icon={s.icon} size={15} />
                    {s.network}
                  </a>
                ))}
              </div>
            ) : (
              <p className="site-footer__about" style={{ marginBlockStart: 0 }}>
                آدرس‌های رسمی پس از تأیید کارفرما اضافه می‌شود.
              </p>
            )}
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>{site.footer.copyright}</span>
          <button
            type="button"
            className="particles-toggle"
            onClick={toggleParticles}
            aria-label="خاموش یا روشن کردن افکت ذرات پس‌زمینه"
          >
            <Sparkles size={14} aria-hidden="true" />
            ذرات پس‌زمینه
          </button>
        </div>
      </div>
    </footer>
  );
}
