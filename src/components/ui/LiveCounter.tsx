'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { APP_CONFIG } from '@/lib/constants';

interface TimeDiff {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeElapsed(startDateStr: string): TimeDiff {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const start = new Date(y || 2026, (m || 8) - 1, d || 3, 0, 0, 0);
  const diffMs = Math.max(0, Date.now() - start.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
}

export function LiveCounter({ compact = false }: { compact?: boolean }) {
  const [elapsed, setElapsed] = useState<TimeDiff | null>(null);

  useEffect(() => {
    setElapsed(computeElapsed(APP_CONFIG.startDate));
    const timer = setInterval(() => {
      setElapsed(computeElapsed(APP_CONFIG.startDate));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const units = [
    { label: 'يوم', value: elapsed ? elapsed.days : '--' },
    { label: 'ساعة', value: elapsed ? String(elapsed.hours).padStart(2, '0') : '--' },
    { label: 'دقيقة', value: elapsed ? String(elapsed.minutes).padStart(2, '0') : '--' },
    { label: 'ثانية', value: elapsed ? String(elapsed.seconds).padStart(2, '0') : '--' },
  ];

  if (compact) {
    return (
      <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-roseGold-400/25 bg-espresso-950/65 px-4 py-2 text-xs text-cream-200 shadow-glowRose">
        <Heart className="h-3.5 w-3.5 fill-roseGold-400 text-roseGold-400" />
        <span className="text-cream-400">كل ثانية وإحنا سوا</span>
        <span className="font-sans font-bold text-velvetGold-300 tabular-nums">
          {elapsed ? `${elapsed.days} يوم` : '-- يوم'}
        </span>
        <span className="text-roseGold-400/60">•</span>
        <span className="font-mono text-roseGold-300 tabular-nums" dir="ltr">
          {elapsed
            ? `${String(elapsed.hours).padStart(2, '0')}:${String(elapsed.minutes).padStart(2, '0')}:${String(elapsed.seconds).padStart(2, '0')}`
            : '--:--:--'}
        </span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="عداد الأيام منذ البداية">
      {units.map((unit) => (
        <div
          key={unit.label}
          className="flex flex-col items-center justify-center rounded-2xl border border-roseGold-400/15 bg-espresso-950/70 px-2 py-3 text-center shadow-[inset_0_1px_0_rgba(255,220,230,0.05)]"
        >
          <span className="font-sans text-xl font-bold text-cream-100 tabular-nums sm:text-2xl">
            {unit.value}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-roseGold-300/80 sm:text-xs">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
