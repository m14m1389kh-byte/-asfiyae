/** انواع داده (schema) برای سیستم محتوای فایل‌محور */

export type MediaType = 'image' | 'video' | 'audio';
export type WorkType = MediaType | 'other';
export type WorkLayout = 'centered' | 'split';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface MediaItem {
  type: MediaType;
  /** مسیر محلی از ریشه /assets/ یا URL خارجی https */
  src: string;
  /** پوستر قبل از پخش ویدئو */
  poster?: string;
  alt: string;
  /** در صورت استفاده از embed خارجی (فقط https و تعیین‌شده توسط مدیر) */
  embedSrc?: string;
}

export interface Credit {
  role: string;
  name: string;
}

export interface Work {
  id: string;
  slug: string;
  title: string;
  categoryId: string;
  type: WorkType;
  description: string;
  longDescription?: string;
  cover: string;
  coverAlt?: string;
  /** نسبت تصویر کارت، مثال: "16/9" — از محتوای واقعی اثر تعیین شود */
  aspect?: string;
  media: MediaItem[];
  /** چیدمان صفحه جزئیات؛ در صورت نبود بر اساس نوع رسانه انتخاب می‌شود */
  layout?: WorkLayout;
  publishedAt?: string;
  /** لینک محل انتشار اصلی اثر */
  originalUrl?: string;
  credits?: Credit[];
  tags?: string[];
  featured?: boolean;
  published: boolean;
  isPlaceholder?: boolean;
  order?: number;
}

export interface Category {
  id: string;
  label: string;
  order?: number;
}

export interface BehindSceneItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  coverAlt?: string;
  aspect?: string;
  media: MediaItem[];
  description: string;
  publishedAt?: string;
  relatedWorkId?: string;
  tags?: string[];
  published: boolean;
  isPlaceholder?: boolean;
  order?: number;
}

export type SocialIcon =
  | 'instagram'
  | 'telegram'
  | 'youtube'
  | 'x'
  | 'linkedin'
  | 'aparat'
  | 'whatsapp'
  | 'website'
  | 'email';

export interface SocialLink {
  id: string;
  network: string;
  url: string;
  handle?: string;
  icon: SocialIcon;
  enabled: boolean;
  isPlaceholder?: boolean;
  order?: number;
}

export interface Capability {
  id: string;
  title: string;
  description: string;
  isPlaceholder?: boolean;
  order?: number;
}

export interface NavLink {
  label: string;
  to: string;
}

export interface FormConfig {
  /** none = پیکربندی‌نشده؛ endpoint = سرویس فرم خارجی؛ mailto = برنامه ایمیل کاربر */
  mode: 'none' | 'endpoint' | 'mailto';
  endpoint?: string;
  mailto?: string;
}

export interface SiteData {
  name: string;
  nameEn: string;
  description: string;
  /** تا زمان جایگزینی محتوای واقعی true بماند؛ بنر پیش‌نمایش نمایش داده می‌شود */
  contentIsPlaceholder: boolean;
  placeholderNotice: string;
  nav: NavLink[];
  hero: {
    badge?: string;
    title: string;
    titleEn?: string;
    subtitle: string;
    primaryCta: NavLink;
    secondaryCta: NavLink;
    image?: string;
  };
  home: {
    featuredTitle: string;
    featuredSubtitle?: string;
    aboutTitle: string;
    aboutText: string;
    capabilitiesTitle: string;
    capabilitiesNote?: string;
    behindTitle: string;
    behindSubtitle?: string;
    ctaTitle: string;
    ctaText: string;
  };
  sectionsTitles: {
    works: string;
    worksIntro?: string;
    behindScenes: string;
    behindScenesIntro?: string;
    about: string;
    collaborate: string;
    contact: string;
    social: string;
  };
  contact: {
    intro: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    formConfig: FormConfig;
  };
  footer: {
    copyright: string;
    note?: string;
  };
  particles: {
    enabledByDefault: boolean;
  };
}

export interface AboutSection {
  id: string;
  title: string;
  text: string;
  image?: string;
  imageAlt?: string;
}

export interface CollaboratePath {
  id: string;
  title: string;
  text: string;
}

export interface PagesData {
  about: {
    title: string;
    intro: string;
    sections: AboutSection[];
    isPlaceholder?: boolean;
  };
  collaborate: {
    title: string;
    intro: string;
    paths: CollaboratePath[];
    formTitle: string;
    formIntro?: string;
    isPlaceholder?: boolean;
  };
  contact: {
    title: string;
    intro: string;
    isPlaceholder?: boolean;
  };
  works: {
    title: string;
    intro: string;
    isPlaceholder?: boolean;
  };
  behindScenes: {
    title: string;
    intro: string;
    isPlaceholder?: boolean;
  };
}
