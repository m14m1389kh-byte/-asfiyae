import { useMemo, useState } from 'react';
import { Search, SearchX, X } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import {
  categories,
  getCategoryCounts,
  getPublishedWorks,
  pages,
  site,
  sortWorks,
  type WorkSort,
} from '../utils/data';
import { WorkCard } from '../components/cards/WorkCard';

type CategoryFilter = 'all' | string;

/**
 * صفحه آرشیو آثار:
 * - دسکتاپ: ناحیه فیلتر کنار گالری
 * - موبایل: نوار چیپ‌های افقی + جست‌وجو و مرتب‌سازی
 * - فیلتر/جست‌وجو/مرتب‌سازی بدون بارگذاری مجدد صفحه
 */
export function Works() {
  useDocumentMeta({
    title: pages.works.title || site.sectionsTitles.works,
    description: site.sectionsTitles.worksIntro,
    path: '/works',
  });

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<WorkSort>('priority');

  const allWorks = getPublishedWorks();
  const counts = getCategoryCounts();

  const filtered = useMemo(() => {
    let list = allWorks;
    if (category !== 'all') list = list.filter((w) => w.categoryId === category);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((w) =>
        [w.title, w.description, w.longDescription ?? '', ...(w.tags ?? [])]
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }
    return sortWorks(list, sort);
  }, [allWorks, category, query, sort]);

  const clearFilters = () => {
    setCategory('all');
    setQuery('');
    setSort('priority');
  };

  const hasActiveFilters = category !== 'all' || query.trim() !== '';

  const catButtons = (
    <ul className="cat-list">
      <li>
        <button
          type="button"
          className={`cat-btn ${category === 'all' ? 'is-active' : ''}`}
          onClick={() => setCategory('all')}
          aria-pressed={category === 'all'}
        >
          همه آثار
          <span className="cat-btn__count">{counts.all ?? 0}</span>
        </button>
      </li>
      {categories.map((cat) => (
        <li key={cat.id}>
          <button
            type="button"
            className={`cat-btn ${category === cat.id ? 'is-active' : ''}`}
            onClick={() => setCategory(cat.id)}
            aria-pressed={category === cat.id}
          >
            {cat.label}
            <span className="cat-btn__count">{counts[cat.id] ?? 0}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  const sortSelect = (
    <select
      className="select sort-select"
      value={sort}
      onChange={(e) => setSort(e.target.value as WorkSort)}
      aria-label="مرتب‌سازی آثار"
    >
      <option value="priority">اولویت نمایش</option>
      <option value="newest">جدیدترین</option>
      <option value="oldest">قدیمی‌ترین</option>
    </select>
  );

  return (
    <div className="page">
      <div className="container">
        <header className="page-head">
          <span className="section-kicker page-head__kicker">گالری</span>
          <h1>{pages.works.title || site.sectionsTitles.works}</h1>
          <p>{site.sectionsTitles.worksIntro || pages.works.intro}</p>
        </header>

        <div className="works-layout">
          {/* ── فیلتر کناری (دسکتاپ) ── */}
          <aside className="filters-side" aria-label="فیلتر آثار">
            <div className="filters-side__group">
              <h2 className="filters-side__title">
                <SearchX size={15} aria-hidden="true" />
                جست‌وجو
              </h2>
              <div className="search-field">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  className="input"
                  placeholder="عنوان یا توضیح…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="جست‌وجو در آثار"
                />
              </div>
            </div>

            <div className="filters-side__group">
              <h2 className="filters-side__title">دسته‌بندی</h2>
              {catButtons}
            </div>

            <div className="filters-side__group">
              <h2 className="filters-side__title">مرتب‌سازی</h2>
              {sortSelect}
            </div>
          </aside>

          {/* ── گالری ── */}
          <section aria-label="فهرست آثار">
            {/* فیلتر موبایل */}
            <div className="filters-mobile">
              <div className="filters-mobile__search search-field">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  className="input"
                  placeholder="جست‌وجو در آثار…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="جست‌وجو در آثار"
                />
              </div>
              <div className="filters-chips" role="group" aria-label="دسته‌بندی‌ها">
                <button
                  type="button"
                  className={`filter-chip ${category === 'all' ? 'is-active' : ''}`}
                  onClick={() => setCategory('all')}
                  aria-pressed={category === 'all'}
                >
                  همه ({counts.all ?? 0})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`filter-chip ${category === cat.id ? 'is-active' : ''}`}
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={category === cat.id}
                  >
                    {cat.label} ({counts[cat.id] ?? 0})
                  </button>
                ))}
              </div>
              <div className="filters-mobile__row">{sortSelect}</div>
            </div>

            <div className="works-toolbar">
              <span className="works-count" aria-live="polite">
                {filtered.length} اثر نمایش داده می‌شود
              </span>
              {hasActiveFilters && (
                <button type="button" className="btn btn--link" onClick={clearFilters}>
                  پاک‌کردن فیلترها
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <SearchX size={28} aria-hidden="true" />
                </div>
                <h3>اثری با این فیلترها پیدا نشد</h3>
                <p>عبارت جست‌وجو یا دسته‌بندی را تغییر دهید.</p>
                <button type="button" className="btn btn--primary" onClick={clearFilters}>
                  پاک‌کردن فیلترها
                </button>
              </div>
            ) : (
              <div className="works-grid">
                {filtered.map((work, i) => (
                  <Reveal key={work.id} delay={(i % 3) * 60}>
                    <WorkCard work={work} wide={i === 0 && filtered.length > 2} />
                  </Reveal>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
