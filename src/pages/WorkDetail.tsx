import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, ExternalLink, Info, Tag } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import {
  getCategoryLabel,
  getRelatedWorks,
  getWorkBySlug,
} from '../utils/data';
import { formatDate, mediaTypeLabel } from '../utils/date';
import { MediaBlock } from '../components/media/MediaBlock';
import { WorkCard } from '../components/cards/WorkCard';
import { asset } from '../utils/asset';
import { NotFound } from './NotFound';

/**
 * صفحه اختصاصی هر اثر — URL مستقل داخل سایت اصفیاء (#/works/slug)
 * refresh مستقیم بدون 404 کار می‌کند (routing مبتنی بر hash).
 * چیدمان: مرکزی (رسانه وسط + توضیحات زیر) یا دوستونه (طبق فیلد layout).
 */
export function WorkDetail() {
  const { slug } = useParams<{ slug: string }>();
  const work = slug ? getWorkBySlug(slug) : undefined;

  useDocumentMeta({
    title: work?.title,
    description: work?.description,
    path: work ? `/works/${work.slug}` : '/works',
  });

  if (!work) return <NotFound />;

  const category = getCategoryLabel(work.categoryId);
  const related = getRelatedWorks(work, 3);
  const mainMedia = work.media[0];
  const extraMedia = work.media.slice(1);
  const layout =
    work.layout ?? (work.type === 'video' || work.type === 'audio' ? 'centered' : 'split');

  const mediaBlock = mainMedia ? (
    <>
      <MediaBlock media={mainMedia} priority />
      {extraMedia.length > 0 && (
        <div className="detail-gallery" aria-label="گالری رسانه اثر">
          {extraMedia.map((m, i) =>
            m.type === 'image' ? (
              <img
                key={i}
                src={asset(m.src)}
                alt={m.alt}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div key={i} className="detail-main" style={{ gridColumn: '1 / -1' }}>
                <MediaBlock media={m} />
              </div>
            ),
          )}
        </div>
      )}
    </>
  ) : null;

  const infoBox = (
    <aside className="info-box" aria-label="مشخصات اثر">
      <h2 className="info-box__title">
        <Info size={17} aria-hidden="true" />
        اطلاعات تکمیلی
      </h2>
      <ul className="info-list">
        <li>
          <span className="info-list__label">دسته‌بندی</span>
          <span className="info-list__value">{category || '—'}</span>
        </li>
        <li>
          <span className="info-list__label">نوع رسانه</span>
          <span className="info-list__value">{mediaTypeLabel(work.type)}</span>
        </li>
        {work.publishedAt && (
          <li>
            <span className="info-list__label">تاریخ انتشار</span>
            <span className="info-list__value">{formatDate(work.publishedAt)}</span>
          </li>
        )}
        {work.credits && work.credits.length > 0 && (
          <li>
            <span className="info-list__label">عوامل</span>
            <span className="info-list__value">
              {work.credits.map((c) => `${c.name} — ${c.role}`).join('، ')}
            </span>
          </li>
        )}
      </ul>

      {work.tags && work.tags.length > 0 && (
        <>
          <h3 className="info-box__title" style={{ marginBlock: '18px 10px' }}>
            <Tag size={15} aria-hidden="true" />
            کلیدواژه‌ها
          </h3>
          <div className="info-tags">
            {work.tags.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
          </div>
        </>
      )}

      {work.originalUrl && (
        <a
          className="btn btn--dark btn--sm"
          href={work.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          مشاهده انتشار اصلی
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      )}
    </aside>
  );

  const description = (
    <div className="detail-description">
      {work.longDescription || work.description}
    </div>
  );

  return (
    <div className="page">
      <div className="container">
        <div className="detail-back">
          <Link to="/works" className="btn btn--ghost btn--sm">
            <ArrowRight size={16} className="flip-when-rtl" aria-hidden="true" />
            بازگشت به آرشیو آثار
          </Link>
        </div>

        <header className="detail-head">
          <div className="detail-meta">
            <span className="chip chip--cat">{category || mediaTypeLabel(work.type)}</span>
            <span className="chip chip--cat">{mediaTypeLabel(work.type)}</span>
            {work.publishedAt && (
              <span
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <CalendarDays size={15} aria-hidden="true" />
                {formatDate(work.publishedAt)}
              </span>
            )}
            {work.isPlaceholder && (
              <span className="chip chip--preview">محتوای پیش‌نمایش</span>
            )}
          </div>
          <h1>{work.title}</h1>
          <p style={{ color: 'var(--text-2)', maxWidth: 680, lineHeight: 2 }}>
            {work.description}
          </p>
        </header>

        <div className={`detail-layout--${layout}`}>
          {layout === 'split' ? (
            <div className="detail-grid">
              <div className="detail-main">{mediaBlock}</div>
              <div className="detail-info">
                {infoBox}
                <div style={{ marginBlockStart: 20 }}>{description}</div>
              </div>
            </div>
          ) : (
            <>
              <div className="detail-main">{mediaBlock}</div>
              <div className="detail-info">{infoBox}</div>
              <div style={{ marginBlockStart: 30 }}>{description}</div>
            </>
          )}
        </div>

        {related.length > 0 && (
          <section className="related" aria-labelledby="related-title">
            <h2 id="related-title">آثار مرتبط</h2>
            <div className="works-grid">
              {related.map((w, i) => (
                <Reveal key={w.id} delay={i * 60}>
                  <WorkCard work={w} showDescription={false} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
