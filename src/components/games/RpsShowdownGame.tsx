'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

type Move = 'rock' | 'paper' | 'scissors';

interface RpsState {
  moves: Record<PersonaId, Move | null>;
  roundId: number;
}

const MOVES: Array<{ id: Move; label: string; symbol: string }> = [
  { id: 'rock', label: 'حجر', symbol: '✊' },
  { id: 'paper', label: 'ورقة', symbol: '✋' },
  { id: 'scissors', label: 'مقص', symbol: '✌️' },
];

function computeRpsWinner(m1: Move, m2: Move): PersonaId | 'draw' {
  if (m1 === m2) return 'draw';
  if (
    (m1 === 'rock' && m2 === 'scissors') ||
    (m1 === 'paper' && m2 === 'rock') ||
    (m1 === 'scissors' && m2 === 'paper')
  ) {
    return 'p1';
  }
  return 'p2';
}

const INITIAL_STATE: RpsState = {
  moves: { p1: null, p2: null },
  roundId: 1,
};

export function RpsShowdownGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<RpsState>(INITIAL_STATE);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [revealedRound, setRevealedRound] = useState<number>(0);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  const { broadcastState } = useGameChannel<RpsState>({
    gameId: 'rps-showdown',
    persona,
    onStateReceived: useCallback((incoming: RpsState) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  const bothPicked = Boolean(state.moves.p1 && state.moves.p2);
  const revealed = bothPicked && revealedRound === state.roundId;

  useEffect(() => {
    if (!bothPicked || revealedRound === state.roundId) return;
    setCountdown(3);
    const t1 = setTimeout(() => setCountdown(2), 550);
    const t2 = setTimeout(() => setCountdown(1), 1100);
    const t3 = setTimeout(() => {
      setCountdown(null);
      setRevealedRound(state.roundId);
      const winner = computeRpsWinner(state.moves.p1!, state.moves.p2!);
      if (winner !== 'draw') {
        triggerHeartShower(20);
        onWinRef.current?.(winner);
      }
    }, 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [bothPicked, revealedRound, state.roundId, state.moves.p1, state.moves.p2]);

  function pickMove(move: Move) {
    if (state.moves[persona]) return;
    const next: RpsState = {
      ...state,
      moves: {
        ...state.moves,
        [persona]: move,
      },
    };
    setState(next);
    broadcastState(next);
  }

  function nextRound() {
    const next: RpsState = {
      moves: { p1: null, p2: null },
      roundId: state.roundId + 1,
    };
    setCountdown(null);
    setState(next);
    broadcastState(next);
  }

  const winner =
    revealed && state.moves.p1 && state.moves.p2
      ? computeRpsWinner(state.moves.p1, state.moves.p2)
      : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-cream-200 font-semibold">
          {countdown !== null
            ? `استعدوا... ${countdown}`
            : winner === 'draw'
              ? 'تعادل! جولة كمان'
              : winner
                ? `الفائز: ${APP_CONFIG.partners[winner].displayName}!`
                : 'اختاروا حركتكم في السر'}
        </span>
        <button
          type="button"
          onClick={nextRound}
          className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3.5 py-1.5 text-xs text-cream-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>جولة جديدة</span>
        </button>
      </div>

      {/* Move Buttons */}
      <div className="grid grid-cols-3 gap-3">
        {MOVES.map((m) => {
          const isMine = state.moves[persona] === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={Boolean(state.moves[persona])}
              onClick={() => pickMove(m.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-4 transition-all ${
                isMine
                  ? 'border-roseGold-400 bg-roseGold-400/20 shadow-glowRose'
                  : 'border-roseGold-400/15 bg-espresso-950/70 hover:border-roseGold-400/40 disabled:opacity-50'
              }`}
            >
              <span className="text-2xl">{m.symbol}</span>
              <span className="text-xs font-bold text-cream-100">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Players Status */}
      <div className="grid grid-cols-2 gap-3">
        {(['p1', 'p2'] as const).map((pid) => {
          const picked = state.moves[pid];
          const moveObj = MOVES.find((m) => m.id === picked);
          return (
            <div
              key={pid}
              className="rounded-2xl border border-white/10 bg-espresso-950/60 p-4 text-center"
            >
              <p
                className="text-xs font-bold"
                style={{ color: APP_CONFIG.partners[pid].accentHex }}
              >
                {APP_CONFIG.partners[pid].displayName}
              </p>
              <p className="mt-2 text-2xl">
                {revealed && moveObj
                  ? moveObj.symbol
                  : picked
                    ? '🔒'
                    : '⏳'}
              </p>
              <p className="mt-1 text-[11px] text-cream-400">
                {revealed && moveObj
                  ? moveObj.label
                  : picked
                    ? 'اختار وجاهز'
                    : 'لسه بيختار'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
