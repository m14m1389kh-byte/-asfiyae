/** قالب‌بندی تاریخ‌ها به فارسی با اعداد فارسی */
const formatter = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  calendar: 'persian',
});

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return formatter.format(date);
  } catch {
    return iso;
  }
}

/** برچسب فارسی برای نوع رسانه */
export function mediaTypeLabel(type: string): string {
  switch (type) {
    case 'image':
      return 'تصویر';
    case 'video':
      return 'ویدئو';
    case 'audio':
      return 'شنیداری';
    case 'other':
      return 'سایر';
    default:
      return '';
  }
}
