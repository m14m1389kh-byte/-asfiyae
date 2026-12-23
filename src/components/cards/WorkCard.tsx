import { Link } from 'react-router-dom';
import { ArrowUpLeft } from 'lucide-react';
import type { Work } from '../../types';
import { asset } from '../../utils/asset';
import { formatDate, mediaTypeLabel } from '../../utils/date';
import { getCategoryLabel } from '../../utils/data';

interface Props {
  work: Work;
  /** کارت شاخص: دو ستونه در گرید دسکتاپ */
  wide?: boolean;
  /** نمایش توضیح یک‌خطی */
  showDescription?: boolean;
}

/**
 * کارت اثر — گوشه‌های گرد، نسبت تصویر بر اساس داده،
 * زوم ملایم در Hover و دسترسی کامل در موبایل (اطلاعات همیشه نمایان).
 */
export function WorkCard({ work, wide = false, showDescription = true }: Props) {
  const category = getCategoryLabel(work.categoryId);

  return (
    <Link
      to={`/works/${work.slug}`}
      className={`work-card ${wide ? 'work-card--wide' : ''}`}
      style={{ ['--card-ratio' as string]: work.aspect || '4/3' }}
      aria-label={`مشاهده اثر: ${work.title}`}
    >
      <div className="work-card__media">
        <img
          src={asset(work.cover)}
          alt={work.coverAlt || work.title}
          loading="lazy"
          decoding="async"
        />
        {work.isPlaceholder && (
          <span className="chip chip--preview work-card__badge">پیش‌نمایش</span>
        )}
        <div className="work-card__overlay" aria-hidden="true">
          <span className="work-card__overlay-hint">
            مشاهده اثر
            <ArrowUpLeft size={15} className="flip-when-rtl" />
          </span>
        </div>
      </div>
      <div className="work-card__body">
        <h3 className="work-card__title">{work.title}</h3>
        <div className="work-card__meta">
          <span className="chip chip--cat">
            {mediaTypeLabel(work.type)}
            {category ? ` · ${category}` : ''}
          </span>
          {work.publishedAt && <span>{formatDate(work.publishedAt)}</span>}
        </div>
        {showDescription && work.description && (
          <p className="work-card__desc">{work.description}</p>
        )}
      </div>
    </Link>
  );
}
