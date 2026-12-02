'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Film,
  Gamepad2,
  Heart,
  Home,
  ListChecks,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  APP_CONFIG,
  getOtherPartnerProfile,
  getPartnerProfile,
  type PersonaId,
} from '@/lib/constants';
import { clearClientAuth, readClientPersona } from '@/lib/client-auth';
import { formatSectionLabel, useSitePresence } from '@/lib/presence';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface DashboardShellProps {
  section: 'dashboard' | 'cinema' | 'bucket-list' | 'games' | 'scratch' | 'soccer-pool';
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'الرئيسية', icon: Home },
  { href: '/dashboard/cinema', label: 'السينما', icon: Film },
  { href: '/dashboard/games', label: 'الألعاب', icon: Gamepad2 },
  { href: '/dashboard/bucket-list', label: 'الأحلام', icon: ListChecks },
  { href: '/dashboard/scratch', label: 'المفاجآت', icon: Sparkles },
];

export function DashboardShell({ section, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [persona, setPersona] = useState<PersonaId | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setPersona(readClientPersona() || 'p1');
  }, []);

  const presence = useSitePresence(persona, section);
  const selfProfile = persona ? getPartnerProfile(persona) : APP_CONFIG.partners.p1;
  const otherProfile = persona ? getOtherPartnerProfile(persona) : APP_CONFIG.partners.p2;

  async function handleLogout() {
    setLoggingOut(true);
    clearClientAuth();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors
    }
    router.replace('/');
    setTimeout(() => {
      if (window.location.pathname !== '/') {
        window.location.replace('/');
      }
    }, 350);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Romantic Top Header */}
      <header className="sticky top-0 z-40 border-b border-roseGold-400/15 bg-espresso-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Live Partner Presence */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="group flex items-center gap-2.5 rounded-xl py-1 pr-1 transition-opacity hover:opacity-90"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-roseGold-400/35 bg-gradient-to-br from-roseGold-400/20 to-velvetGold-400/15 text-roseGold-300 shadow-glowRose">
                <Heart className="h-4 w-4 fill-roseGold-400/80" />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="block font-poetic text-xl font-bold leading-[1.35] text-cream-100">
                  {APP_CONFIG.appName}
                </span>
                <span className="hidden font-display text-[10px] italic tracking-wider text-roseGold-300/75 sm:block">
                  Besbes &amp; Lolo
                </span>
              </div>
            </Link>

            {/* Partner Presence Pill */}
            <div className="hidden items-center gap-2 rounded-full border border-roseGold-400/15 bg-espresso-900/80 px-3.5 py-1.5 text-xs md:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  presence.partnerOnline
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                    : 'bg-roseGold-400/40'
                }`}
              />
              <span className="text-cream-200">
                {presence.partnerOnline
                  ? `${otherProfile.displayName} منوّرة هنا • ${formatSectionLabel(presence.partnerSection)}`
                  : otherProfile.id === 'p2'
                    ? `مستنيين ${otherProfile.displayName} تنوّرنا`
                    : `مستنيين ${otherProfile.displayName} ينوّرنا`}
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden items-center gap-1 rounded-full border border-roseGold-400/15 bg-espresso-900/75 p-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-l from-roseGold-400/20 to-velvetGold-400/15 text-cream-100 border border-roseGold-400/30 shadow-sm'
                      : 'text-cream-400 hover:bg-white/[0.04] hover:text-cream-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Self Identity + Theme Toggle + Logout */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div
              className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: selfProfile.accentBorder,
                backgroundColor: selfProfile.accentSoft,
                color: selfProfile.accentHex,
              }}
            >
              <Heart className="h-3 w-3 fill-current" />
              <span>نورت يا {selfProfile.displayName}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="تسجيل الخروج"
              title="قفل السهرة"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-roseGold-400/15 bg-espresso-900/80 text-cream-400 transition-colors hover:border-roseGold-400/45 hover:text-roseGold-300 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Nav */}
        <div className="flex items-center justify-between gap-2 border-t border-roseGold-400/10 px-4 py-2 lg:hidden overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-roseGold-400/20 text-cream-100 border border-roseGold-400/30'
                      : 'text-cream-400 hover:text-cream-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
