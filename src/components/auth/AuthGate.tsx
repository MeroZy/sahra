'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  Delete,
  Heart,
  HelpCircle,
  Lock,
  Sparkles,
} from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { hasStoredClientSession, persistClientAuth } from '@/lib/client-auth';
import { triggerHeartShower } from '@/lib/romantic-effects';
import { LiveCounter } from '@/components/ui/LiveCounter';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

gsap.registerPlugin(useGSAP);

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

export function AuthGate() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [isChecking, setIsChecking] = useState(true);
  const [persona, setPersona] = useState<PersonaId | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setIsChecking(false);
    }, 1200);

    const existingPersona = hasStoredClientSession();
    if (existingPersona) {
      persistClientAuth(existingPersona);
      router.replace('/dashboard');
      setTimeout(() => {
        if (window.location.pathname !== '/dashboard') {
          window.location.replace('/dashboard');
        }
      }, 450);
    } else {
      setIsChecking(false);
      clearTimeout(safetyTimer);
    }

    return () => clearTimeout(safetyTimer);
  }, [router]);

  useGSAP(
    () => {
      if (isChecking) return;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      gsap.from('.gate-stagger', {
        y: 14,
        autoAlpha: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      });
    },
    { scope: rootRef, dependencies: [isChecking] }
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (submitting || isChecking) return;
      if (/^\d$/.test(e.key)) {
        setError(null);
        setPin((prev) => (prev.length < 8 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setError(null);
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length >= 4 && persona) {
        void handleSubmit();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function handleKeyPress(key: (typeof KEYPAD_KEYS)[number]) {
    if (submitting) return;
    setError(null);
    if (key === 'clear') {
      setPin('');
      return;
    }
    if (key === 'back') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    setPin((prev) => (prev.length < 8 ? prev + key : prev));
  }

  async function handleSubmit() {
    if (!persona) {
      setError('اختاروا الأول مين داخل (بسبس ولا لولو)');
      return;
    }
    if (pin.length < 4) {
      setError('اكتبوا الـ 4 أرقام الأول');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: pin, persona }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'الكود غلط.. جربوا تاني');
        setPin('');
        setSubmitting(false);
        return;
      }

      persistClientAuth(persona);
      triggerHeartShower(32);

      try {
        const confettiModule = await import('canvas-confetti');
        confettiModule.default({
          particleCount: 65,
          spread: 75,
          origin: { y: 0.62 },
          colors: ['#F28CA4', '#F4C584', '#FDF4F5', '#E26C89'],
        });
      } catch {
        // Ignore confetti failures
      }

      router.replace('/dashboard');
      setTimeout(() => {
        if (window.location.pathname !== '/dashboard') {
          window.location.replace('/dashboard');
        }
      }, 450);
    } catch {
      setError('حصل مشكلة في الاتصال.. جربوا تاني');
      setSubmitting(false);
    }
  }

  if (isChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-roseGold-400/35 bg-roseGold-400/15 text-roseGold-300 shadow-glowRose animate-pulse">
            <Heart className="h-6 w-6 fill-roseGold-400/80" />
          </div>
          <p className="font-poetic text-base text-cream-200">بنفتح سهرتنا...</p>
        </div>
      </div>
    );
  }

  const slots = [0, 1, 2, 3];

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-screen flex-col items-center justify-center px-4 py-6"
    >
      <div className="fixed top-4 left-4 z-30">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-4">
        {/* Romantic Crest & Header */}
        <div className="gate-stagger text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-roseGold-400/35 bg-gradient-to-br from-roseGold-400/20 to-velvetGold-400/15 shadow-glowRose">
            <Heart className="h-5 w-5 fill-roseGold-400 text-roseGold-300 animate-gentle-pulse" />
          </div>

          <div className="flex flex-col items-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-roseGold-400/25 bg-roseGold-400/10 px-3.5 py-1 text-xs font-medium text-roseGold-300">
              <span>{APP_CONFIG.partners.p1.displayName}</span>
              <Heart className="h-3 w-3 fill-roseGold-400 text-roseGold-400" />
              <span>{APP_CONFIG.partners.p2.displayName}</span>
            </div>
            <h1 className="pt-2 pb-1 font-poetic text-5xl font-bold leading-[1.5] text-cream-100 sm:text-6xl">
              {APP_CONFIG.appName}
            </h1>
            <p className="mt-1 font-display text-xs italic tracking-[0.2em] text-velvetGold-300/80 uppercase">
              Our Private Midnight Space
            </p>
          </div>

          <p className="text-sm text-cream-400">{APP_CONFIG.tagline}</p>
        </div>

        {/* Live Counter Card */}
        <div className="gate-stagger lounge-surface-rose rounded-3xl p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-cream-200">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-velvetGold-300" />
              <span>من أول مرة اتكلمنا في 3 أغسطس</span>
            </span>
            <span className="font-display text-[11px] italic text-roseGold-300/80" dir="ltr">
              03 · 08 · 2026
            </span>
          </div>
          <LiveCounter />
        </div>

        {/* Auth Gate Card */}
        <div className="gate-stagger lounge-surface rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Step 1: Persona Selector */}
          <div>
            <p className="mb-2.5 text-xs font-semibold text-cream-200">
              مين منوّر السهرة دلوقتي؟
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(['p1', 'p2'] as const).map((id) => {
                const partner = APP_CONFIG.partners[id];
                const selected = persona === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPersona(id);
                      setError(null);
                    }}
                    className={`group relative flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 transition-all duration-200 ${
                      selected
                        ? `bg-espresso-800/95 ${id === 'p1' ? 'shadow-glowGold' : 'shadow-glowRose'}`
                        : 'border-roseGold-400/15 bg-espresso-950/60 hover:border-roseGold-400/35 hover:bg-espresso-900/80'
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: partner.accentHex,
                          }
                        : undefined
                    }
                  >
                    <Heart
                      className={`h-4 w-4 transition-transform group-hover:scale-110 ${
                        selected ? 'fill-current' : ''
                      }`}
                      style={{ color: partner.accentHex }}
                    />
                    <span className="font-sans text-base font-bold text-cream-100">
                      {partner.displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Passcode Display */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-cream-200">
                <Lock className="h-3.5 w-3.5 text-roseGold-300" />
                <span>كود الدخول السري</span>
              </span>
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] text-cream-400 transition-colors hover:text-velvetGold-300"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>تلميح</span>
              </button>
            </div>

            {showHint && (
              <p className="mb-3 rounded-xl border border-velvetGold-400/30 bg-velvetGold-400/10 px-3 py-2 text-xs text-velvetGold-300">
                أجمل يوم في السنة.. اليوم اللي نورت فيه لولو الدنيا
              </p>
            )}

            <div className="mb-3 grid grid-cols-4 gap-2.5" dir="ltr">
              {slots.map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`flex h-12 items-center justify-center rounded-2xl border transition-all ${
                      filled
                        ? 'border-roseGold-400/60 bg-roseGold-400/15 text-roseGold-300 shadow-glowRose'
                        : 'border-roseGold-400/15 bg-espresso-950/70 text-cream-600'
                    }`}
                  >
                    {filled ? (
                      <Heart className="h-4 w-4 fill-roseGold-400 text-roseGold-300" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-cream-600/50" />
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-roseGold-400/40 bg-roseGold-600/20 px-3 py-2 text-center text-xs text-roseGold-300"
              >
                {error}
              </p>
            )}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2" dir="ltr">
              {KEYPAD_KEYS.map((key) => {
                if (key === 'clear') {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeyPress(key)}
                      className="flex h-12 items-center justify-center rounded-2xl border border-roseGold-400/15 bg-espresso-950/60 text-xs font-medium text-cream-400 transition-colors hover:bg-espresso-800 hover:text-cream-100 active:scale-95"
                    >
                      مسح
                    </button>
                  );
                }
                if (key === 'back') {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeyPress(key)}
                      aria-label="حذف رقم"
                      className="flex h-12 items-center justify-center rounded-2xl border border-roseGold-400/15 bg-espresso-950/60 text-cream-400 transition-colors hover:bg-espresso-800 hover:text-cream-100 active:scale-95"
                    >
                      <Delete className="h-4 w-4" />
                    </button>
                  );
                }
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeyPress(key)}
                    className="flex h-12 items-center justify-center rounded-2xl border border-roseGold-400/15 bg-espresso-900/75 font-sans text-lg font-semibold text-cream-100 transition-all hover:border-roseGold-400/45 hover:bg-espresso-800 active:scale-95"
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || pin.length < 4 || !persona}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-roseGold-400 via-roseGold-300 to-velvetGold-400 px-5 py-3.5 font-sans text-sm font-bold text-espresso-950 shadow-glowRose transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>{submitting ? 'بنفتح باب القلب...' : 'ادخلوا سهرتنا'}</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
