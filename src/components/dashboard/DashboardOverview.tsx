'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpLeft,
  Film,
  Gamepad2,
  Heart,
  ListChecks,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import {
  APP_CONFIG,
  DASHBOARD_SECTIONS,
  getOtherPartnerProfile,
  getPartnerProfile,
  type PersonaId,
  type SectionDefinition,
} from '@/lib/constants';
import { readClientPersona } from '@/lib/client-auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatSectionLabel, useSitePresence } from '@/lib/presence';
import {
  triggerHeartBurstFromElement,
  triggerHeartShower,
} from '@/lib/romantic-effects';
import { LiveCounter } from '@/components/ui/LiveCounter';
import { DashboardShell } from '@/components/ui/DashboardShell';

gsap.registerPlugin(useGSAP);

const SECTION_ICONS: Record<SectionDefinition['id'], typeof Gamepad2> = {
  games: Gamepad2,
  cinema: Film,
  'bucket-list': ListChecks,
  scratch: Sparkles,
};

export function DashboardOverview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [persona, setPersona] = useState<PersonaId>('p1');
  const [nudgeIndex, setNudgeIndex] = useState<number | null>(null);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const [supabaseReady, setSupabaseReady] = useState(true);

  useEffect(() => {
    const stored = readClientPersona();
    if (stored) setPersona(stored);
    setSupabaseReady(isSupabaseConfigured());
  }, []);

  const presence = useSitePresence(persona, 'dashboard');
  const selfProfile = getPartnerProfile(persona);
  const otherProfile = getOtherPartnerProfile(persona);

  useGSAP(
    () => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      gsap.from('.dash-animate', {
        y: 10,
        autoAlpha: 0,
        duration: 0.42,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity,visibility',
      });
    },
    { scope: containerRef }
  );

  function triggerNudge(e: React.MouseEvent<HTMLButtonElement>) {
    setNudgeIndex((prev) =>
      prev === null ? 0 : (prev + 1) % APP_CONFIG.besbesNudgeReplies.length
    );
    setHeartBurstKey((k) => k + 1);
    triggerHeartBurstFromElement(e.currentTarget, 12);
    triggerHeartShower(22);
  }

  return (
    <DashboardShell section="dashboard">
      <div ref={containerRef} className="space-y-6">
        {/* Intimate Hero Card */}
        <section className="dash-animate lounge-surface-rose relative overflow-hidden rounded-3xl p-6 sm:p-8">
          {/* Soft candlelight halo inside hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-roseGold-400/15 blur-3xl"
          />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-roseGold-400/20 bg-espresso-950/65 px-3.5 py-1 text-xs text-cream-200">
                <span
                  className={`h-2 w-2 rounded-full ${
                    presence.partnerOnline
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                      : 'bg-roseGold-400/45'
                  }`}
                />
                <span>
                  {presence.partnerOnline
                    ? `${otherProfile.displayName} منوّرة هنا دلوقتي • ${formatSectionLabel(presence.partnerSection)}`
                    : otherProfile.id === 'p2'
                      ? `مستنيين ${otherProfile.displayName} تنوّر سهرتنا`
                      : `مستنيين ${otherProfile.displayName} ينوّر سهرتنا`}
                </span>
              </div>

              <div className="space-y-1.5">
                <h1 className="font-poetic text-3xl font-bold tracking-tight text-cream-100 sm:text-4xl">
                  {persona === 'p2'
                    ? `نورتي سهرتنا يا عيون ${APP_CONFIG.partners.p1.displayName}`
                    : `سهرتنا حلوة بوجودك يا ${selfProfile.displayName}`}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-cream-200/85">
                  كل حاجة هنا معمولة على مزاجكم.. اختاروا تحبوا نبدأ ليلتنا إزاي النهاردة.
                </p>
              </div>

              <div className="pt-1">
                <LiveCounter compact />
              </div>
            </div>

            {/* Warm Interactive Love Whisper Widget */}
            <div className="relative w-full rounded-2xl border border-roseGold-400/25 bg-espresso-950/75 p-4 sm:p-5 lg:max-w-sm shadow-glowRose">
              {heartBurstKey > 0 && (
                <div
                  key={heartBurstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-6 flex gap-2"
                >
                  <Heart className="animate-float-heart h-4 w-4 fill-roseGold-400 text-roseGold-300" />
                  <Heart
                    className="animate-float-heart h-3 w-3 fill-velvetGold-300 text-velvetGold-300"
                    style={{ animationDelay: '0.12s' }}
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-roseGold-300">
                  <Heart className="h-4 w-4 fill-roseGold-400/75 text-roseGold-300" />
                  <span>همسة دافية</span>
                </div>
                <button
                  type="button"
                  onClick={triggerNudge}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-roseGold-400/25 to-velvetGold-400/20 px-3.5 py-1.5 text-xs font-bold text-roseGold-300 border border-roseGold-400/35 transition-all hover:brightness-110 active:scale-95"
                >
                  <MessageCircleHeart className="h-3.5 w-3.5" />
                  <span>{persona === 'p2' ? 'يا بسبس!' : 'رسالة حلوة لـ لولو'}</span>
                </button>
              </div>

              <p className="mt-3 min-h-[2.75rem] font-poetic text-base leading-relaxed text-cream-100">
                {nudgeIndex !== null
                  ? APP_CONFIG.besbesNudgeReplies[nudgeIndex]
                  : 'لمسة صغيرة هنا تطلعلك كلام دافي من القلب قبل ما نبدأ السهرة.'}
              </p>
            </div>
          </div>
        </section>

        {/* Romantic Bento Grid */}
        <section aria-label="أقسام سهرة">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DASHBOARD_SECTIONS.map((item) => {
              const Icon = SECTION_ICONS[item.id];
              const isGold = item.accent === 'gold';
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="dash-animate lounge-surface group relative overflow-hidden flex flex-col justify-between rounded-3xl p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-roseGold-400/35 hover:shadow-glowRose"
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-12 -left-12 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100 ${
                      isGold ? 'bg-velvetGold-400/15' : 'bg-roseGold-400/15'
                    }`}
                  />

                  <div className="relative space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                          isGold
                            ? 'border-velvetGold-400/35 bg-velvetGold-400/15 text-velvetGold-300 shadow-glowGold'
                            : 'border-roseGold-400/35 bg-roseGold-400/15 text-roseGold-300 shadow-glowRose'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>

                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-roseGold-400/20 bg-espresso-950/60 text-cream-400 transition-all group-hover:border-roseGold-400/40 group-hover:text-roseGold-300">
                        <ArrowUpLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <p
                        className={`text-[11px] font-semibold ${
                          isGold ? 'text-velvetGold-300/90' : 'text-roseGold-300/90'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                      <h2 className="font-poetic text-2xl font-bold text-cream-100">
                        {item.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-cream-400">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Subtle Setup Note (tucked quietly at bottom so it doesn't break the romantic mood) */}
        {!supabaseReady && (
          <p className="dash-animate text-center text-[11px] text-cream-600">
            وضع المعاينة المحلي — المزامنة اللايف وبياناتكم الحقيقية هتتفعل أول ما نربط Supabase.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
