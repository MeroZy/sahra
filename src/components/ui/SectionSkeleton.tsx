'use client';

import Link from 'next/link';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { DashboardShell } from '@/components/ui/DashboardShell';

interface SectionSkeletonProps {
  section: 'cinema' | 'bucket-list' | 'games' | 'scratch' | 'soccer-pool';
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accent?: 'gold' | 'rose';
  children?: React.ReactNode;
}

export function SectionSkeleton({
  section,
  title,
  subtitle,
  icon: Icon,
  accent = 'rose',
  children,
}: SectionSkeletonProps) {
  const isGold = accent === 'gold';

  return (
    <DashboardShell section={section}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                isGold
                  ? 'border-velvetGold-400/35 bg-velvetGold-400/15 text-velvetGold-300 shadow-glowGold'
                  : 'border-roseGold-400/35 bg-roseGold-400/15 text-roseGold-300 shadow-glowRose'
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-poetic text-2xl font-bold text-cream-100 sm:text-3xl">
                {title}
              </h1>
              <p className="text-sm text-cream-400">{subtitle}</p>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/20 bg-espresso-900/80 px-4 py-2 text-xs font-medium text-cream-200 transition-colors hover:border-roseGold-400/40 hover:text-roseGold-300"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>رجوع للرئيسية</span>
          </Link>
        </div>

        {children}
      </div>
    </DashboardShell>
  );
}
