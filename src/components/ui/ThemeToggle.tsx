import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

const LABELS: Record<string, string> = {
  light: 'تم روشن',
  dark: 'تم تیره',
  system: 'پیروی از سیستم',
};

/** چرخه تم: روشن → تیره → سیستم (ذخیره در مرورگر کاربر) */
export function ThemeToggle() {
  const { preference, cycle } = useTheme();
  const Icon = preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={cycle}
      aria-label={`تغییر تم — در حال حاضر: ${LABELS[preference]}`}
      title={`تم: ${LABELS[preference]}`}
    >
      <Icon size={19} aria-hidden="true" />
    </button>
  );
}
