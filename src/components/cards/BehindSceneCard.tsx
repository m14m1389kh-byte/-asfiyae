import { Link } from 'react-router-dom';
import { ArrowUpLeft } from 'lucide-react';
import type { BehindSceneItem } from '../../types';
import { asset } from '../../utils/asset';
import { formatDate } from '../../utils/date';

interface Props {
  item: BehindSceneItem;
}

/** کارت محتوای پشت‌صحنه — تأکید بر روایت روند تولید */
export function BehindSceneCard({ item }: Props) {
  return (
    <Link
      to={`/behind-scenes/${item.slug}`}
      className="bs-card"
      style={{ ['--card-ratio' as string]: item.aspect || '16/10' }}
      aria-label={`مشاهده پشت‌صحنه: ${item.title}`}
    >
      <div className="bs-card__media">
        <img
          src={asset(item.cover)}
          alt={item.coverAlt || item.title}
          loading="lazy"
          decoding="async"
        />
        {item.isPlaceholder && (
          <span className="chip chip--preview work-card__badge">پیش‌نمایش</span>
        )}
      </div>
      <div className="bs-card__body">
        <h3 className="bs-card__title">{item.title}</h3>
        <div className="bs-card__meta">
          {item.publishedAt && <span>{formatDate(item.publishedAt)}</span>}
          <span className="chip chip--cat">پشت‌صحنه</span>
        </div>
        <p className="bs-card__desc">{item.description}</p>
        <span className="btn btn--link" aria-hidden="true">
          مشاهده جزئیات
          <ArrowUpLeft size={15} className="flip-when-rtl" />
        </span>
      </div>
    </Link>
  );
}
