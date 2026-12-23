import { useCallback, useEffect, useState } from 'react';
import type { ThemePreference } from '../types';

const STORAGE_KEY = 'asfiyae-theme';

function getStoredPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    /* localStorage در دسترس نیست */
  }
  return 'system';
}

function resolve(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return pref;
}

export interface ThemeApi {
  preference: ThemePreference;
  resolved: 'light' | 'dark';
  cycle: () => void;
}

/** مدیریت تم روشن/تیره/سیستم با ذخیره در مرورگر کاربر */
export function useTheme(): ThemeApi {
  const [preference, setPreference] = useState<ThemePreference>(getStoredPreference);
  const [resolved, setResolved] = useState<'light' | 'dark'>(() =>
    resolve(getStoredPreference()),
  );

  useEffect(() => {
    const next = resolve(preference);
    setResolved(next);
    document.documentElement.setAttribute('data-theme', next);
    document.documentElement.setAttribute('data-theme-pref', preference);
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* نادیده گرفتن */
    }
  }, [preference]);

  // پیروی زنده از تنظیم سیستم‌عامل
  useEffect(() => {
    if (preference !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const next = mq.matches ? 'dark' : 'light';
      setResolved(next);
      document.documentElement.setAttribute('data-theme', next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [preference]);

  const cycle = useCallback(() => {
    setPreference((prev) =>
      prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : 'light',
    );
  }, []);

  return { preference, resolved, cycle };
}
