import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/** 404 داخلی (برای مسیرهای ناشناخته در hash routing) */
export function NotFound() {
  useDocumentMeta({ title: 'صفحه پیدا نشد', description: 'صفحه مورد نظر وجود ندارد.' });

  return (
    <div className="page">
      <div className="container notfound">
        <div className="notfound__code">۴۰۴</div>
        <h1>صفحه‌ای پیدا نشد</h1>
        <p>آدرس واردشده وجود ندارد یا جابه‌جا شده است.</p>
        <div className="notfound__actions">
          <Link to="/" className="btn btn--primary">
            <Home size={17} aria-hidden="true" />
            صفحه اصلی
          </Link>
          <Link to="/works" className="btn btn--ghost">
            مشاهده آثار
            <ArrowLeft size={16} className="flip-when-rtl" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
