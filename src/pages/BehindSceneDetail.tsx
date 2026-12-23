import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Link2 } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  getPublishedBehindScenes,
  getPublishedWorks,
} from '../utils/data';
import { formatDate } from '../utils/date';
import { asset } from '../utils/asset';
import { MediaBlock } from '../components/media/MediaBlock';
import { NotFound } from './NotFound';

/** صفحه جزئیات یک محتوای پشت‌صحنه */
export function BehindSceneDetail() {
  const { slug } = useParams<{ slug: string }>();
  const item = getPublishedBehindScenes().find((b) => b.slug === slug);

  useDocumentMeta({
    title: item?.title,
    description: item?.description,
    path: item ? `/behind-scenes/${item.slug}` : '/behind-scenes',
  });

  if (!item) return <NotFound />;

  const relatedWork = item.relatedWorkId
    ? getPublishedWorks().find((w) => w.id === item.relatedWorkId)
    : undefined;
  const mainMedia = item.media[0];

  return (
    <div className="page">
      <div className="container container--narrow">
        <div className="detail-back">
          <Link to="/behind-scenes" className="btn btn--ghost btn--sm">
            <ArrowRight size={16} className="flip-when-rtl" aria-hidden="true" />
            بازگشت به پشت‌صحنه
          </Link>
        </div>

        <header className="detail-head">
          <div className="detail-meta">
            <span className="chip chip--cat">پشت‌صحنه</span>
            {item.publishedAt && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CalendarDays size={15} aria-hidden="true" />
                {formatDate(item.publishedAt)}
              </span>
            )}
            {item.isPlaceholder && (
              <span className="chip chip--preview">محتوای پیش‌نمایش</span>
            )}
          </div>
          <h1>{item.title}</h1>
        </header>

        <div className="detail-main" style={{ marginBlockEnd: 26 }}>
          {mainMedia ? (
            <MediaBlock media={mainMedia} priority />
          ) : (
            <div className="detail-media">
              <img src={asset(item.cover)} alt={item.coverAlt || item.title} />
            </div>
          )}
        </div>

        <div className="detail-description">{item.description}</div>

        {relatedWork && (
          <div className="info-box" style={{ marginBlockStart: 28 }}>
            <h2 className="info-box__title">
              <Link2 size={17} aria-hidden="true" />
              اثر مرتبط
            </h2>
            <Link to={`/works/${relatedWork.slug}`} className="btn btn--ghost btn--sm">
              {relatedWork.title}
              <ArrowRight size={15} className="flip-when-rtl" aria-hidden="true" />
            </Link>
          </div>
        )}

        {item.tags && item.tags.length > 0 && (
          <div className="info-tags" style={{ marginBlockStart: 22 }}>
            {item.tags.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
