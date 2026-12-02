'use client';

import { useCallback, useState } from 'react';
import { Disc3, Send, Sparkles } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

interface WheelState {
  promptIndex: number | null;
  rotation: number;
  spinning: boolean;
  answers: Record<PersonaId, string>;
}

const PROMPTS = [
  'أول انطباع جالك عني لما اتكلمنا؟',
  'أكتر حاجة بتطمنك في وجودي؟',
  'تحدي: ابعت ريكورد أو رسالة فيها أغنية لينا!',
  'أكتر ذكرى بيننا مستحيل تنساها؟',
  'لو هنسافر مكان بكرة بس إحنا الاتنين، نروح فين؟',
  'صفة فيا بتحبها حتى لو غريبة؟',
  'تحدي: قول حاجة نفسها تسمعها دلوقتي فوراً!',
  'أكتر وقت بتفتقدني فيه في يومك؟',
];

const INITIAL_STATE: WheelState = {
  promptIndex: null,
  rotation: 0,
  spinning: false,
  answers: { p1: '', p2: '' },
};

export function FortuneWheelGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<WheelState>(INITIAL_STATE);
  const [myDraft, setMyDraft] = useState('');

  const { partnerInRoom, broadcastState } = useGameChannel<WheelState>({
    gameId: 'fortune-wheel',
    persona,
    onStateReceived: useCallback((incoming: WheelState) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  function spinWheel() {
    if (state.spinning) return;
    const nextIdx = Math.floor(Math.random() * PROMPTS.length);
    const segmentAngle = 360 / PROMPTS.length;
    const extraSpins = 360 * 4;
    const nextRotation = state.rotation + extraSpins + (360 - nextIdx * segmentAngle);

    const spinningState: WheelState = {
      promptIndex: nextIdx,
      rotation: nextRotation,
      spinning: true,
      answers: { p1: '', p2: '' },
    };

    setState(spinningState);
    setMyDraft('');
    broadcastState(spinningState);

    setTimeout(() => {
      const settled: WheelState = { ...spinningState, spinning: false };
      setState(settled);
      broadcastState(settled);
      triggerHeartShower(16);
      onWin?.(persona);
    }, 2200);
  }

  function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!myDraft.trim()) return;
    const next: WheelState = {
      ...state,
      answers: {
        ...state.answers,
        [persona]: myDraft.trim(),
      },
    };
    setState(next);
    broadcastState(next);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cream-400">
        <span>
          {partnerInRoom
            ? 'انتوا الاتنين في الغرفة دلوقتي'
            : 'تقدروا تلفوا العجلة سوا أو فردي'}
        </span>
        <button
          type="button"
          onClick={spinWheel}
          disabled={state.spinning}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-velvetGold-400 to-roseGold-400 px-5 py-2 text-xs font-bold text-espresso-950 shadow-glowGold transition-all hover:brightness-105 disabled:opacity-50"
        >
          <Disc3 className={`h-4 w-4 ${state.spinning ? 'animate-spin' : ''}`} />
          <span>{state.spinning ? 'بتلف...' : 'لف العجلة'}</span>
        </button>
      </div>

      {/* Wheel Visual */}
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="relative flex h-52 w-52 items-center justify-center">
          <div className="absolute -top-2 z-10 h-4 w-4 rotate-45 rounded-sm bg-velvetGold-300 shadow-glowGold" />
          <div
            className="flex h-full w-full items-center justify-center rounded-full border-4 border-velvetGold-400/50 shadow-glowRose transition-transform duration-[2200ms] ease-out"
            style={{
              transform: `rotate(${state.rotation}deg)`,
              background:
                'conic-gradient(from 0deg, #381E2E 0deg 45deg, #24111B 45deg 90deg, #4B2337 90deg 135deg, #24111B 135deg 180deg, #381E2E 180deg 225deg, #24111B 225deg 270deg, #4B2337 270deg 315deg, #24111B 315deg 360deg)',
            }}
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-velvetGold-300/60 bg-espresso-950 text-velvetGold-300">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Prompt Display */}
        <div className="w-full rounded-2xl border border-roseGold-400/25 bg-espresso-950/75 p-4 text-center">
          <p className="font-poetic text-lg font-bold text-cream-100">
            {state.promptIndex !== null
              ? PROMPTS[state.promptIndex]
              : 'اضغطوا "لف العجلة" عشان يطلع سؤال أو تحدي'}
          </p>
        </div>
      </div>

      {/* Synced Answers */}
      {state.promptIndex !== null && (
        <div className="space-y-3">
          <form onSubmit={submitAnswer} className="flex gap-2">
            <input
              type="text"
              value={myDraft}
              onChange={(e) => setMyDraft(e.target.value)}
              placeholder="اكتبوا إجابتكم هنا..."
              className="flex-1 rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2.5 text-sm text-cream-100 placeholder:text-cream-600 focus:border-roseGold-400/50 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-roseGold-400/20 border border-roseGold-400/35 px-4 py-2 text-xs font-bold text-roseGold-300"
            >
              <Send className="h-3.5 w-3.5" />
              <span>إرسال</span>
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['p1', 'p2'] as const).map((pid) => (
              <div
                key={pid}
                className="rounded-2xl border border-white/10 bg-espresso-950/60 p-3.5"
              >
                <p
                  className="text-[11px] font-bold"
                  style={{ color: APP_CONFIG.partners[pid].accentHex }}
                >
                  إجابة {APP_CONFIG.partners[pid].displayName}
                </p>
                <p className="mt-1 text-sm text-cream-100">
                  {state.answers[pid] || 'لسه بيكتب...'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
