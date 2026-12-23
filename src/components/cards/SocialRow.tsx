import { ExternalLink } from 'lucide-react';
import type { SocialLink } from '../../types';
import { SocialIcon } from '../ui/SocialIcon';

/**
 * ردیف شبکه اجتماعی — آیکون، نام و آدرس حساب + دکمه «مشاهده».
 * لینک خارجی با rel="noopener noreferrer" باز می‌شود.
 */
export function SocialRow({ social }: { social: SocialLink }) {
  return (
    <div className="social-row">
      <span className="social-row__icon">
        <SocialIcon icon={social.icon} size={22} />
      </span>
      <div className="social-row__info">
        <div className="social-row__name">
          {social.network}
          {social.isPlaceholder && (
            <span className="chip chip--preview">پیش‌نمایش</span>
          )}
        </div>
        {social.handle && <div className="social-row__handle">{social.handle}</div>}
      </div>
      <div className="social-row__action">
        <a
          className="btn btn--dark btn--sm"
          href={social.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          مشاهده
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
