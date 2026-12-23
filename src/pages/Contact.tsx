import { Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import { getEnabledSocials, pages, site } from '../utils/data';
import { SocialRow } from '../components/cards/SocialRow';

/**
 * صفحه تماس — پنل بزرگ شبکه‌های اجتماعی مطابق رفرنس
 * + اطلاعات تماس فقط در صورت ارائه واقعی.
 */
export function Contact() {
  const contactPage = pages.contact;
  const socials = getEnabledSocials();
  const info = site.contact;

  useDocumentMeta({
    title: contactPage.title || site.sectionsTitles.contact,
    description: contactPage.intro || info.intro,
    path: '/contact',
  });

  const hasContactInfo = Boolean(info.email || info.phone || info.address);

  return (
    <div className="page">
      <div className="container">
        <header className="page-head">
          <span className="section-kicker page-head__kicker">ارتباط</span>
          <h1>{contactPage.title || site.sectionsTitles.contact}</h1>
          <p>{contactPage.intro || info.intro}</p>
        </header>

        <div className="contact-layout">
          <Reveal className="contact-intro-card">
            <h2>راه‌های ارتباطی</h2>
            <p>{info.intro}</p>

            {hasContactInfo ? (
              <ul className="contact-info-list">
                {info.email && (
                  <li>
                    <span className="contact-info-list__icon">
                      <Mail size={19} aria-hidden="true" />
                    </span>
                    <span>
                      ایمیل:{' '}
                      <a href={`mailto:${info.email}`} dir="ltr">
                        {info.email}
                      </a>
                    </span>
                  </li>
                )}
                {info.phone && (
                  <li>
                    <span className="contact-info-list__icon">
                      <Phone size={19} aria-hidden="true" />
                    </span>
                    <span>
                      تلفن:{' '}
                      <a href={`tel:${info.phone.replace(/\s/g, '')}`} dir="ltr">
                        {info.phone}
                      </a>
                    </span>
                  </li>
                )}
                {info.address && (
                  <li>
                    <span className="contact-info-list__icon">
                      <MapPin size={19} aria-hidden="true" />
                    </span>
                    <span>{info.address}</span>
                  </li>
                )}
              </ul>
            ) : (
              <p className="form-note" style={{ marginBlockStart: 18 }}>
                اطلاعات تماس (ایمیل، تلفن، نشانی) فعلاً ثبت نشده است؛ تا زمان ارائه
                واقعی توسط کارفرما، داده‌ای نمایش داده نمی‌شود.
              </p>
            )}

            <div style={{ marginBlockStart: 24, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/collaborate" className="btn btn--primary btn--sm">
                <MessageSquare size={16} aria-hidden="true" />
                ثبت درخواست همکاری
              </Link>
            </div>
          </Reveal>

          <Reveal className="social-panel" delay={80}>
            <h2 className="social-panel__title">
              {site.sectionsTitles.social}
              {site.contentIsPlaceholder && (
                <span className="chip chip--preview">پیش‌نمایش</span>
              )}
            </h2>

            {socials.length > 0 ? (
              <>
                {socials.map((s) => (
                  <SocialRow key={s.id} social={s} />
                ))}
                <p
                  className="field__hint"
                  style={{ marginBlockStart: 16, display: 'block' }}
                >
                  آدرس‌های بالا نمونه پیش‌نمایش‌اند؛ با آدرس‌های رسمی در فایل
                  social-links.json جایگزین می‌شوند.
                </p>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <MessageSquare size={26} aria-hidden="true" />
                </div>
                <h3>شبکه اجتماعی فعالی ثبت نشده</h3>
                <p>پس از افزودن آدرس‌های رسمی، اینجا نمایش داده می‌شود.</p>
              </div>
            )}
          </Reveal>
        </div>
      </div>
    </div>
  );
}
