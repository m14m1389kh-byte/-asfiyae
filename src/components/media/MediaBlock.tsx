import { asset } from '../../utils/asset';
import type { MediaItem } from '../../types';

interface Props {
  media: MediaItem;
  /** اولین رسانه اصلی صفحه است (preload بیشتر) */
  priority?: boolean;
}

/**
 * رندر رسانه اصلی هر اثر:
 * - تصویر: lazy + decoding async
 * - ویدئو: پلیر داخلی، پوستر، بدون autoplay صدا، preload=metadata
 * - صوت: پلیر داخلی
 * - embed خارجی: فقط با embedSrc معتبر https تعیین‌شده توسط مدیر
 */
export function MediaBlock({ media, priority = false }: Props) {
  if (media.embedSrc) {
    return (
      <div className="detail-media">
        <iframe
          src={media.embedSrc}
          title={media.alt}
          loading={priority ? 'eager' : 'lazy'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  if (media.type === 'video') {
    return (
      <div className="detail-media">
        <video
          controls
          preload="metadata"
          poster={media.poster ? asset(media.poster) : undefined}
          playsInline
          aria-label={media.alt}
        >
          <source src={asset(media.src)} />
          مرورگر شما از پخش ویدئو پشتیبانی نمی‌کند.
        </video>
      </div>
    );
  }

  if (media.type === 'audio') {
    return (
      <div className="detail-media">
        <audio controls preload="metadata" aria-label={media.alt}>
          <source src={asset(media.src)} />
          مرورگر شما از پخش صوت پشتیبانی نمی‌کند.
        </audio>
      </div>
    );
  }

  return (
    <div className="detail-media">
      <img
        src={asset(media.src)}
        alt={media.alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </div>
  );
}
