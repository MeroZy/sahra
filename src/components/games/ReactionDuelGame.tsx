'use client';

import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

interface ReactionState {
  phase: 'idle' | 'waiting' | 'go' | 'done';
  goAt: number | null;
  times: Record<PersonaId, number | null>;
  fouls: Record<PersonaId, boolean>;
}

const INITIAL_STATE: ReactionState = {
  phase: 'idle',
  goAt: null,
  times: { p1: null, p2: null },
  fouls: { p1: false, p2: false },
};

function computeReactionWinner(state: ReactionState): PersonaId | 'draw' | null {
  const { p1: t1, p2: t2 } = state.times;
  const { p1: f1, p2: f2 } = state.fouls;

  if (f1 && !f2) return 'p2';
  if (f2 && !f1) return 'p1';
  if (f1 && f2) return 'draw';
  if (t1 !== null && t2 !== null) {
    if (t1 === t2) return 'draw';
    return t1 < t2 ? 'p1' : 'p2';
  }
  return null;
}

export function ReactionDuelGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<ReactionState>(INITIAL_STATE);

  const { broadcastState } = useGameChannel<ReactionState>({
    gameId: 'reaction-duel',
    persona,
    onStateReceived: useCallback((incoming: ReactionState) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  useEffect(() => {
    if (state.phase !== 'waiting' || !state.goAt) return;
    const delay = Math.max(0, state.goAt - Date.now());
    const timer = setTimeout(() => {
      setState((prev) =>
        prev.phase === 'waiting' ? { ...prev, phase: 'go' } : prev
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [state.phase, state.goAt]);

  function startRound() {
    const delay = 1600 + Math.floor(Math.random() * 2400);
    const next: ReactionState = {
      phase: 'waiting',
      goAt: Date.now() + delay,
      times: { p1: null, p2: null },
      fouls: { p1: false, p2: false },
    };
    setState(next);
    broadcastState(next);
  }

  function handleTap() {
    if (state.phase === 'idle' || state.phase === 'done') return;

    if (state.phase === 'waiting' && state.goAt && Date.now() < state.goAt) {
      const next: ReactionState = {
        ...state,
        phase: 'done',
        fouls: { ...state.fouls, [persona]: true },
      };
      setState(next);
      broadcastState(next);
      const w = computeReactionWinner(next);
      if (w && w !== 'draw') onWin?.(w);
      return;
    }

    if (state.times[persona] !== null) return;
    const elapsed = Math.max(1, Date.now() - (state.goAt || Date.now()));
    const nextTimes = { ...state.times, [persona]: elapsed };
    const bothDone = nextTimes.p1 !== null && nextTimes.p2 !== null;

    const next: ReactionState = {
      ...state,
      phase: bothDone ? 'done' : 'go',
      times: nextTimes,
    };
    setState(next);
    broadcastState(next);

    if (bothDone) {
      const winner = computeReactionWinner(next);
      if (winner && winner !== 'draw') {
        triggerHeartShower(20);
        onWin?.(winner);
      }
    }
  }

  const winner = computeReactionWinner(state);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-cream-200">
          {state.phase === 'idle'
            ? 'اضغطوا "ابدأ الجولة" واستنوا الإشارة الخضرا'
            : state.phase === 'waiting'
              ? 'استنوا.. لسه!'
              : state.phase === 'go'
                ? 'اضغط دلوقتي بسرعة!'
                : winner === 'draw'
                  ? 'تعادل!'
                  : winner
                    ? `الأسرع: ${APP_CONFIG.partners[winner].displayName}!`
                    : 'انتهت الجولة'}
        </span>

        <button
          type="button"
          onClick={startRound}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvetGold-400/35 bg-velvetGold-400/15 px-3.5 py-1.5 text-xs font-bold text-velvetGold-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>ابدأ الجولة</span>
        </button>
      </div>

      <button
        type="button"
        onClick={handleTap}
        disabled={state.phase === 'idle' || state.phase === 'done'}
        className={`flex h-40 w-full flex-col items-center justify-center gap-2 rounded-3xl border text-center transition-all ${
          state.phase === 'go'
            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 shadow-[0_0_40px_-8px_rgba(52,211,153,0.5)]'
            : state.phase === 'waiting'
              ? 'border-roseGold-400/50 bg-roseGold-500/15 text-roseGold-200'
              : 'border-white/10 bg-espresso-950/75 text-cream-400'
        }`}
      >
        <Zap className="h-8 w-8" />
        <span className="font-sans text-lg font-extrabold">
          {state.phase === 'go'
            ? 'اضغط حالا!'
            : state.phase === 'waiting'
              ? 'ركزوا.. متضغطوش قبل الإشارة'
              : 'ساحة الاختبار'}
        </span>
      </button>

      <div className="grid grid-cols-2 gap-3 text-center">
        {(['p1', 'p2'] as const).map((pid) => (
          <div
            key={pid}
            className="rounded-2xl border border-white/10 bg-espresso-950/60 p-3"
          >
            <p
              className="text-xs font-bold"
              style={{ color: APP_CONFIG.partners[pid].accentHex }}
            >
              {APP_CONFIG.partners[pid].displayName}
            </p>
            <p className="mt-1 font-mono text-sm text-cream-100">
              {state.fouls[pid]
                ? 'استعجل بدري ❌'
                : state.times[pid] !== null
                  ? `${state.times[pid]} ms`
                  : '—'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
