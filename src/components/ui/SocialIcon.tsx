import type { SocialIcon as SocialIconType } from '../../types';

interface IconProps {
  size?: number;
}

type IconComponent = (props: IconProps) => React.JSX.Element;

function makeSvg(path: React.ReactNode, viewBox = '0 0 24 24'): IconComponent {
  return function BrandIcon({ size = 20 }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {path}
      </svg>
    );
  };
}

const InstagramIcon = makeSvg(
  <>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
  </>,
);

const TelegramIcon = makeSvg(
  <>
    <path d="M21 4 3.5 10.7c-.9.4-.9 1.1.1 1.4l4.4 1.4 1.7 5.2c.2.7.7.8 1.3.3l2.5-2 4.4 3.2c.7.5 1.3.2 1.5-.7L22.6 5.4c.2-1-.4-1.6-1.6-1.4Z" />
    <path d="m8 13.5 10.5-7" />
  </>,
);

const YoutubeIcon = makeSvg(
  <>
    <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
    <path d="m10.2 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" />
  </>,
);

const XIcon = makeSvg(
  <>
    <path d="M4 4l7.4 9.6L4.4 20h2.3l5.7-5.3L16.8 20H20l-7.7-10L18.9 4h-2.3l-5 4.7L8.2 4H4Z" fill="currentColor" stroke="none" />
  </>,
);

const LinkedinIcon = makeSvg(
  <>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M7.5 10.5V17" />
    <circle cx="7.5" cy="7.4" r="0.9" fill="currentColor" stroke="none" />
    <path d="M11.5 17v-3.7c0-1.4.9-2.4 2.3-2.4s2.2 1 2.2 2.4V17" />
    <path d="M11.5 10.5V17" />
  </>,
);

const WhatsappIcon = makeSvg(
  <>
    <path d="M12 3.5a8.4 8.4 0 0 0-7.2 12.7L3.5 20.5l4.5-1.2A8.4 8.4 0 1 0 12 3.5Z" />
    <path d="M9 8.8c.3-.6.6-.6.9-.6h.5c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.6l-.4.5c-.1.2-.2.3 0 .6.3.5 1 1.3 1.8 1.8.3.2.5.1.7 0l.5-.5c.2-.2.4-.2.6-.1l1.4.6c.2.1.3.3.3.5v.5c0 .4-.2.7-.7.9-.5.3-1.3.4-2.4 0-1.5-.5-3.1-1.9-4-3.4-.5-1-.6-1.9-.4-2.6Z" />
  </>,
);

const AparatIcon = makeSvg(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.5 16 12 8.5 14.5 16" />
    <path d="M10.4 13.6h3.2" />
  </>,
);

const ICONS: Record<SocialIconType, IconComponent> = {
  instagram: InstagramIcon,
  telegram: TelegramIcon,
  youtube: YoutubeIcon,
  x: XIcon,
  linkedin: LinkedinIcon,
  aparat: AparatIcon,
  whatsapp: WhatsappIcon,
  website: makeSvg(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.3 2.3 3.4 5.2 3.4 8.5S14.3 18.2 12 20.5c-2.3-2.3-3.4-5.2-3.4-8.5S9.7 5.8 12 3.5Z" />
    </>,
  ),
  email: makeSvg(
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m4.5 8 6.4 4.4c.6.4 1.4.4 2 0L19.5 8" />
    </>,
  ),
};

/** آیکون اختصاصی هر شبکه اجتماعی (SVG سبک، هماهنگ با لوسید) */
export function SocialIcon({ icon, size = 20 }: { icon: SocialIconType; size?: number }) {
  const Icon = ICONS[icon] ?? ICONS.website;
  return <Icon size={size} />;
}
