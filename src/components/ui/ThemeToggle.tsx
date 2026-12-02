'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { safeGetStorage, safeSetStorage } from '@/lib/client-auth';

type ThemeMode = 'plum' | 'blush';

const THEME_STORAGE_KEY = 'sahra_theme_mode';

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>('plum');

  useEffect(() => {
    const saved = safeGetStorage(THEME_STORAGE_KEY);
    if (saved === 'blush' || saved === 'plum') {
      setMode(saved);
      document.documentElement.dataset.theme = saved === 'blush' ? 'blush' : '';
    }
  }, []);

  function toggleTheme() {
    const next: ThemeMode = mode === 'plum' ? 'blush' : 'plum';
    setMode(next);
    safeSetStorage(THEME_STORAGE_KEY, next);
    document.documentElement.dataset.theme = next === 'blush' ? 'blush' : '';
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="تبديل إضاءة الموقع"
      title={mode === 'plum' ? 'تحويل للوضع الوردي الفاتح' : 'تحويل لسهرة ليلية دافية'}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-roseGold-400/25 bg-espresso-900/80 px-3 text-xs font-medium text-cream-200 transition-colors hover:border-roseGold-400/50 hover:text-roseGold-300"
    >
      {mode === 'plum' ? (
        <>
          <Sun className="h-3.5 w-3.5 text-velvetGold-300" />
          <span className="hidden sm:inline">فاتح</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-roseGold-300" />
          <span className="hidden sm:inline">ليلي</span>
        </>
      )}
    </button>
  );
}
