import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import {
  getCategoryLabel,
  getPublishedBehindScenes,
  searchWorks,
} from '../../utils/data';
import { asset } from '../../utils/asset';
import { mediaTypeLabel } from '../../utils/date';

interface Props {
  onClose: () => void;
}

/** پنل جست‌وجوی شناور — Escape برای بستن، نتایج لینک‌دار به صفحات داخلی */
export function SearchOverlay({ onClose }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const workResults = useMemo(() => searchWorks(query), [query]);
  const behindResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return getPublishedBehindScenes().filter((b) =>
      [b.title, b.description].join(' ').toLowerCase().includes(q),
    );
  }, [query]);

  const hasQuery = query.trim().length > 0;
  const total = workResults.length + behindResults.length;

  const goFirst = () => {
    const first = workResults[0] ?? behindResults[0];
    if (!first) return;
    const path = workResults[0] ? `/works/${first.slug}` : `/behind-scenes/${first.slug}`;
    onClose();
    navigate(path);
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="جست‌وجو در سایت"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="search-panel">
        <div className="search-panel__bar">
          <Search size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="search-panel__input"
            placeholder="جست‌وجوی عنوان، توضیح یا برچسب آثار…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') goFirst();
            }}
            aria-label="عبارت جست‌وجو"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="بستن جست‌وجو"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="search-results" aria-live="polite">
          {!hasQuery && (
            <p className="search-empty">
              عنوان اثر، توضیحات یا برچسب مورد نظر را بنویسید.
            </p>
          )}
          {hasQuery && total === 0 && (
            <p className="search-empty">
              نتیجه‌ای برای «{query}» پیدا نشد.
            </p>
          )}
          {workResults.map((w) => (
            <Link
              key={w.id}
              to={`/works/${w.slug}`}
              className="search-result"
              onClick={onClose}
            >
              <img
                className="search-result__thumb"
                src={asset(w.cover)}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>
                <span className="search-result__title">{w.title}</span>
                <br />
                <span className="search-result__type">
                  اثر · {mediaTypeLabel(w.type)}
                  {getCategoryLabel(w.categoryId)
                    ? ` · ${getCategoryLabel(w.categoryId)}`
                    : ''}
                </span>
              </span>
            </Link>
          ))}
          {behindResults.map((b) => (
            <Link
              key={b.id}
              to={`/behind-scenes/${b.slug}`}
              className="search-result"
              onClick={onClose}
            >
              <img
                className="search-result__thumb"
                src={asset(b.cover)}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>
                <span className="search-result__title">{b.title}</span>
                <br />
                <span className="search-result__type">پشت‌صحنه</span>
              </span>
            </Link>
          ))}
        </div>

        <div className="search-panel__footer">
          <span>
            {hasQuery ? `${total} نتیجه` : 'جست‌وجو در آثار و پشت‌صحنه'}
          </span>
          <span>
            <kbd>Enter</kbd> رفتن به نتیجه اول · <kbd>Esc</kbd> بستن
          </span>
        </div>
      </div>
    </div>
  );
}
