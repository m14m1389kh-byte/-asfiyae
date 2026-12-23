import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import { pages, site } from '../utils/data';
import { asset } from '../utils/asset';

/** صفحه درباره ما — بخش‌بندی‌شده؛ فقط محتوای واقعی و تأییدشده */
export function About() {
  const about = pages.about;
  useDocumentMeta({
    title: about.title || site.sectionsTitles.about,
    description: about.intro,
    path: '/about',
  });

  return (
    <div className="page">
      <div className="container">
        <header className="page-head">
          <span className="section-kicker page-head__kicker">معرفی</span>
          <h1>{about.title}</h1>
          <p>{about.intro}</p>
          {about.isPlaceholder && (
            <p
              className="form-note"
              style={{ display: 'inline-block', marginBlockStart: 14 }}
            >
              این متن پیش‌نمایش است و با محتوای واقعی تأییدشده کارفرما جایگزین
              می‌شود.
            </p>
          )}
        </header>

        <div className="about-hero section">
          <img
            src={asset('/assets/images/hero/preview-hero.webp')}
            alt="تصویر پیش‌نمایش بخش درباره ما"
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="about-sections">
          {about.sections.map((section) => (
            <Reveal key={section.id} className="about-block">
              <div>
                <h2>{section.title}</h2>
                <p>{section.text}</p>
              </div>
              {section.image && (
                <div className="about-block__media">
                  <img
                    src={asset(section.image)}
                    alt={section.imageAlt || section.title}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              )}
            </Reveal>
          ))}
        </div>

        <div className="cta-band section" style={{ marginBlockStart: 'var(--section-gap)' }}>
          <h2>با اصفیاء همکاری کنید</h2>
          <p>برای طرح پروژه یا درخواست همکاری، از صفحه همکاری اقدام کنید.</p>
          <Link to="/collaborate" className="btn btn--primary">
            ورود به صفحه همکاری
            <ArrowLeft size={17} className="flip-when-rtl" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
