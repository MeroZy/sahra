'use client';

import { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import {
  subscribeHeartBurst,
  subscribeHeartShower,
} from '@/lib/romantic-effects';

interface FloatingAmbientHeart {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  color: 'rose' | 'gold' | 'blush';
  kind: 'heart' | 'sparkle';
}

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  rotate: number;
  color: string;
  isSparkle: boolean;
}

interface ShowerParticle {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  color: string;
  sway: number;
}

const AMBIENT_ITEMS: FloatingAmbientHeart[] = [
  { id: 1, left: '6%', size: 18, duration: 15, delay: 0, drift: 26, color: 'rose', kind: 'heart' },
  { id: 2, left: '14%', size: 13, duration: 19, delay: 3, drift: -20, color: 'gold', kind: 'sparkle' },
  { id: 3, left: '23%', size: 22, duration: 17, delay: 1.5, drift: 30, color: 'blush', kind: 'heart' },
  { id: 4, left: '34%', size: 14, duration: 21, delay: 5, drift: -18, color: 'rose', kind: 'heart' },
  { id: 5, left: '46%', size: 16, duration: 16, delay: 2.5, drift: 22, color: 'gold', kind: 'sparkle' },
  { id: 6, left: '57%', size: 20, duration: 18, delay: 6, drift: -28, color: 'rose', kind: 'heart' },
  { id: 7, left: '68%', size: 15, duration: 14, delay: 1, drift: 18, color: 'blush', kind: 'heart' },
  { id: 8, left: '78%', size: 14, duration: 20, delay: 4, drift: -22, color: 'gold', kind: 'sparkle' },
  { id: 9, left: '86%', size: 21, duration: 16, delay: 2, drift: 24, color: 'rose', kind: 'heart' },
  { id: 10, left: '93%', size: 16, duration: 18, delay: 7, drift: -20, color: 'blush', kind: 'heart' },
  { id: 11, left: '39%', size: 19, duration: 22, delay: 9, drift: 20, color: 'rose', kind: 'heart' },
  { id: 12, left: '73%', size: 18, duration: 17, delay: 8, drift: -24, color: 'blush', kind: 'heart' },
];

const BURST_COLORS = ['#F28CA4', '#FBBCC9', '#F4C584', '#FF6B8B', '#FDF4F5'];

let nextParticleId = 1;

export function RomanticBackdrop() {
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const [showers, setShowers] = useState<ShowerParticle[]>([]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const unsubBurst = subscribeHeartBurst((x, y, count = 7) => {
      const created: BurstParticle[] = Array.from({ length: count }).map((_, idx) => ({
        id: nextParticleId++,
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 14,
        dx: (Math.random() - 0.5) * 90,
        dy: -(55 + Math.random() * 75),
        size: 13 + Math.random() * 11,
        rotate: (Math.random() - 0.5) * 44,
        color: BURST_COLORS[idx % BURST_COLORS.length],
        isSparkle: idx % 4 === 3,
      }));

      setBursts((prev) => [...prev.slice(-36), ...created]);
      setTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setBursts((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1150);
    });

    const unsubShower = subscribeHeartShower((count = 28) => {
      const created: ShowerParticle[] = Array.from({ length: count }).map((_, idx) => ({
        id: nextParticleId++,
        left: 3 + Math.random() * 94,
        size: 15 + Math.random() * 14,
        duration: 2.6 + Math.random() * 1.9,
        delay: Math.random() * 0.7,
        color: BURST_COLORS[idx % BURST_COLORS.length],
        sway: (Math.random() - 0.5) * 70,
      }));

      setShowers((prev) => [...prev.slice(-40), ...created]);
      setTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setShowers((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 5200);
    });

    // Subtle tap/click heart pop anywhere on the page
    function handlePointerDown(e: PointerEvent) {
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(target?.closest('button, a, input, textarea, select'));
      const unsubCount = isInteractive ? 5 : 3;
      const created: BurstParticle[] = Array.from({ length: unsubCount }).map((_, idx) => ({
        id: nextParticleId++,
        x: e.clientX + (Math.random() - 0.5) * 18,
        y: e.clientY + (Math.random() - 0.5) * 10,
        dx: (Math.random() - 0.5) * 65,
        dy: -(42 + Math.random() * 55),
        size: 11 + Math.random() * 8,
        rotate: (Math.random() - 0.5) * 38,
        color: BURST_COLORS[idx % BURST_COLORS.length],
        isSparkle: idx === 2,
      }));

      setBursts((prev) => [...prev.slice(-36), ...created]);
      setTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setBursts((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1100);
    }

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      unsubBurst();
      unsubShower();
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {/* Candlelight & Velvet Rose Bokeh Orbs */}
      <div className="animate-gentle-pulse absolute -top-28 right-[8%] h-[28rem] w-[28rem] rounded-full bg-roseGold-500/[0.12] blur-[110px]" />
      <div
        className="animate-gentle-pulse absolute top-[35%] -left-24 h-[24rem] w-[24rem] rounded-full bg-velvetGold-400/[0.09] blur-[100px]"
        style={{ animationDelay: '1.8s' }}
      />
      <div
        className="animate-gentle-pulse absolute -bottom-32 right-[25%] h-[26rem] w-[26rem] rounded-full bg-roseGold-600/[0.13] blur-[120px]"
        style={{ animationDelay: '0.9s' }}
      />

      {/* Continuously Rising & Swaying Romantic Hearts */}
      {AMBIENT_ITEMS.map((item) => {
        const colorClass =
          item.color === 'gold'
            ? 'text-velvetGold-300/45 fill-velvetGold-300/25'
            : item.color === 'blush'
              ? 'text-roseGold-300/45 fill-roseGold-300/30'
              : 'text-roseGold-400/50 fill-roseGold-400/35';

        return (
          <div
            key={item.id}
            className="animate-rise-heart absolute -bottom-10"
            style={
              {
                left: item.left,
                animationDuration: `${item.duration}s`,
                animationDelay: `${item.delay}s`,
                '--drift-x': `${item.drift}px`,
              } as React.CSSProperties
            }
          >
            {item.kind === 'sparkle' ? (
              <Sparkles
                className={colorClass}
                style={{ width: item.size, height: item.size }}
              />
            ) : (
              <Heart
                className={`${colorClass} drop-shadow-[0_0_8px_rgba(242,140,164,0.35)]`}
                style={{ width: item.size, height: item.size }}
              />
            )}
          </div>
        );
      })}

      {/* Click / Button Heart Bursts */}
      {bursts.map((p) => (
        <div
          key={p.id}
          className="animate-burst-heart fixed"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              '--burst-x': `${p.dx}px`,
              '--burst-y': `${p.dy}px`,
              '--burst-rot': `${p.rotate}deg`,
              color: p.color,
            } as React.CSSProperties
          }
        >
          {p.isSparkle ? (
            <Sparkles style={{ width: p.size, height: p.size }} />
          ) : (
            <Heart
              className="fill-current drop-shadow-[0_0_10px_rgba(242,140,164,0.65)]"
              style={{ width: p.size, height: p.size }}
            />
          )}
        </div>
      ))}

      {/* Falling Romantic Heart Shower */}
      {showers.map((s) => (
        <div
          key={s.id}
          className="animate-shower-heart fixed -top-8"
          style={
            {
              left: `${s.left}vw`,
              animationDuration: `${s.duration}s`,
              animationDelay: `${s.delay}s`,
              '--sway-x': `${s.sway}px`,
              color: s.color,
            } as React.CSSProperties
          }
        >
          <Heart
            className="fill-current drop-shadow-[0_0_10px_rgba(242,140,164,0.6)]"
            style={{ width: s.size, height: s.size }}
          />
        </div>
      ))}
    </div>
  );
}
