import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clapperboard, SearchX } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import {
  getPublishedBehindScenes,
  getPublishedWorks,
  pages,
  site,
} from '../utils/data';
import { BehindSceneCard } from '../components/cards/BehindSceneCard';

/** صفحه پشت‌صحنه — گالری روند تولید با فیلتر بر اساس پروژه مرتبط */
export function BehindScenes() {
  useDocumentMeta({
    title: pages.behindScenes.title || site.sectionsTitles.behindScenes,
    description: site.sectionsTitles.behindScenesIntro,
    path: '/behind-scenes',
  });

  const items = getPublishedBehindScenes();
  const works = getPublishedWorks();
  const [relatedFilter, setRelatedFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    let list = items;
    if (relatedFilter !== 'all') {
      list = list.filter((b) => b.relatedWorkId === relatedFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((b) =>
        [b.title, b.description, ...(b.tags ?? [])].join(' ').toLowerCase().includes(q),
      );
    }
    return list;
  }, [items, relatedFilter, query]);

  // پروژه‌هایی که پشت‌صحنه مرتبط دارند
  const relatedOptions = works.filter((w) =>
    items.some((b) => b.relatedWorkId === w.id),
  );

  return (
    <div className="page">
      <div className="container">
        <header className="page-head">
          <span className="section-kicker page-head__kicker">
            <Clapperboard size={13} aria-hidden="true" />
            روند تولید
          </span>
          <h1>{pages.behindScenes.title || site.sectionsTitles.behindScenes}</h1>
          <p>{site.sectionsTitles.behindScenesIntro || pages.behindScenes.intro}</p>
        </header>

        {(relatedOptions.length > 0 || query) && (
          <div className="works-toolbar">
            <div className="search-field" style={{ minWidth: 260, flex: 1, maxWidth: 420 }}>
              <SearchX size={16} aria-hidden="true" />
              <input
                type="search"
                className="input"
                placeholder="جست‌وجو در پشت‌صحنه…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="جست‌وجو در پشت‌صحنه"
              />
            </div>
            {relatedOptions.length > 0 && (
              <select
                className="select sort-select"
                value={relatedFilter}
                onChange={(e) => setRelatedFilter(e.target.value)}
                aria-label="فیلتر بر اساس پروژه"
              >
                <option value="all">همه پروژه‌ها</option>
                {relatedOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <SearchX size={28} aria-hidden="true" />
            </div>
            <h3>محتوایی با این فیلتر پیدا نشد</h3>
            <p>فیلتر یا عبارت جست‌وجو را تغییر دهید.</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setRelatedFilter('all');
                setQuery('');
              }}
            >
              پاک‌کردن فیلترها
            </button>
          </div>
        ) : (
          <div className="behind-grid">
            {filtered.map((item, i) => (
              <Reveal key={item.id} delay={(i % 3) * 60}>
                <BehindSceneCard item={item} />
              </Reveal>
            ))}
          </div>
        )}

        <div style={{ marginBlockStart: 40, textAlign: 'center' }}>
          <Link to="/works" className="btn btn--ghost">
            مشاهده آثار منتشرشده
            <ArrowLeft size={16} className="flip-when-rtl" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
