import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpLeft, Clapperboard, Sparkles } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import {
  getFeaturedWorks,
  getPublishedBehindScenes,
  getPublishedCapabilities,
  site,
} from '../utils/data';
import { asset } from '../utils/asset';
import { WorkCard } from '../components/cards/WorkCard';
import { BehindSceneCard } from '../components/cards/BehindSceneCard';
import { CapabilityCard } from '../components/cards/CapabilityCard';

export function Home() {
  useDocumentMeta({ title: '', description: site.description, path: '/' });

  const featured = getFeaturedWorks(6);
  const behind = getPublishedBehindScenes().slice(0, 3);
  const capabilities = getPublishedCapabilities();

  return (
    <div className="page">
      <div className="container">
        {/* ═══ Hero ═══ */}
        <section className="hero section" aria-labelledby="hero-title">
          <div className="hero__bg" aria-hidden="true">
            {site.hero.image && (
              <img src={asset(site.hero.image)} alt="" fetchPriority="high" />
            )}
          </div>
          <div className="hero__content">
            {site.hero.badge && (
              <span className="hero__badge">
                <Sparkles size={14} aria-hidden="true" />
                {site.hero.badge}
              </span>
            )}
            <h1 className="hero__title" id="hero-title">
              {site.hero.title}
              {site.hero.titleEn && (
                <span className="hero__title-en">{site.hero.titleEn}</span>
              )}
            </h1>
            <p className="hero__subtitle">{site.hero.subtitle}</p>
            <div className="hero__actions">
              <Link to={site.hero.primaryCta.to} className="btn btn--primary">
                {site.hero.primaryCta.label}
                <ArrowUpLeft size={17} className="flip-when-rtl" aria-hidden="true" />
              </Link>
              <Link to={site.hero.secondaryCta.to} className="btn btn--ghost">
                {site.hero.secondaryCta.label}
              </Link>
            </div>
          </div>
        </section>

        {/* ═══ آثار منتخب ═══ */}
        {featured.length > 0 && (
          <section className="section" aria-labelledby="featured-title">
            <Reveal>
              <div className="section-head">
                <div className="section-head__titles">
                  <span className="section-kicker">گالری رسانه‌ای</span>
                  <h2 className="section-title" id="featured-title">
                    {site.home.featuredTitle}
                  </h2>
                  {site.home.featuredSubtitle && (
                    <p className="section-subtitle">{site.home.featuredSubtitle}</p>
                  )}
                </div>
                <Link to="/works" className="btn btn--ghost btn--sm">
                  مشاهده همه آثار
                  <ArrowLeft size={16} className="flip-when-rtl" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
            <div className="works-grid">
              {featured.map((work, i) => (
                <Reveal key={work.id} delay={(i % 3) * 70}>
                  <WorkCard work={work} wide={i === 0} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ═══ معرفی اصفیاء ═══ */}
        <section className="section" aria-labelledby="about-title">
          <div className="about-split">
            <Reveal className="about-split__body">
              <span className="section-kicker">معرفی</span>
              <h2 id="about-title">{site.home.aboutTitle}</h2>
              <p>{site.home.aboutText}</p>
              <Link to="/about" className="btn btn--ghost">
                بیشتر درباره ما
                <ArrowLeft size={16} className="flip-when-rtl" aria-hidden="true" />
              </Link>
            </Reveal>
            <Reveal className="about-split__media" delay={90}>
              <img
                src={asset('/assets/images/about/preview-about.webp')}
                alt="تصویر پیش‌نمایش معرفی اصفیاء"
                loading="lazy"
                decoding="async"
              />
            </Reveal>
          </div>
        </section>

        {/* ═══ توانمندی‌ها ═══ */}
        {capabilities.length > 0 && (
          <section className="section" aria-labelledby="cap-title">
            <Reveal>
              <div className="section-head">
                <div className="section-head__titles">
                  <span className="section-kicker">حوزه فعالیت</span>
                  <h2 className="section-title" id="cap-title">
                    {site.home.capabilitiesTitle}
                  </h2>
                  {site.home.capabilitiesNote && (
                    <p className="section-subtitle">{site.home.capabilitiesNote}</p>
                  )}
                </div>
              </div>
            </Reveal>
            <div className="capabilities-grid">
              {capabilities.map((cap, i) => (
                <Reveal key={cap.id} delay={(i % 4) * 60}>
                  <CapabilityCard capability={cap} index={i} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ═══ پشت‌صحنه ═══ */}
        {behind.length > 0 && (
          <section className="section" aria-labelledby="behind-title">
            <Reveal>
              <div className="section-head">
                <div className="section-head__titles">
                  <span className="section-kicker">
                    <Clapperboard size={13} aria-hidden="true" />
                    روند تولید
                  </span>
                  <h2 className="section-title" id="behind-title">
                    {site.home.behindTitle}
                  </h2>
                  {site.home.behindSubtitle && (
                    <p className="section-subtitle">{site.home.behindSubtitle}</p>
                  )}
                </div>
                <Link to="/behind-scenes" className="btn btn--ghost btn--sm">
                  همه پشت‌صحنه‌ها
                  <ArrowLeft size={16} className="flip-when-rtl" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
            <div className="behind-grid">
              {behind.map((item, i) => (
                <Reveal key={item.id} delay={(i % 3) * 70}>
                  <BehindSceneCard item={item} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ═══ دعوت به همکاری ═══ */}
        <section className="section" aria-labelledby="cta-title">
          <Reveal className="cta-band">
            <h2 id="cta-title">{site.home.ctaTitle}</h2>
            <p>{site.home.ctaText}</p>
            <Link to="/collaborate" className="btn btn--primary">
              ورود به صفحه همکاری
              <ArrowUpLeft size={17} className="flip-when-rtl" aria-hidden="true" />
            </Link>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
