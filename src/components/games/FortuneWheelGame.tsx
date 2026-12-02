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

export function FortuneWheelGame({ persona }: { persona: PersonaId }) {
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
    let nextIdx = Math.floor(Math.random() * PROMPTS.length);
    if (PROMPTS.length > 1 && nextIdx === state.promptIndex) {
      nextIdx = (nextIdx + 1) % PROMPTS.length;
    }

    const segmentAngle = 360 / PROMPTS.length;
    const baseTurns = Math.ceil(state.rotation / 360) * 360 + 360 * 5;
    const targetOffset = 360 - (nextIdx * segmentAngle + segmentAngle / 2);
    const nextRotation = baseTurns + targetOffset;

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
    }, 2250);
  }

  function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!myDraft.trim() || state.spinning) return;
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

  const showPrompt = !state.spinning && state.promptIndex !== null;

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
        <div className="relative flex h-56 w-56 items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-2.5 z-10 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-velvetGold-300 drop-shadow-[0_2px_6px_rgba(247,204,142,0.7)]" />

          <div
            className="relative flex h-full w-full items-center justify-center rounded-full border-4 border-velvetGold-400/60 shadow-glowRose transition-transform duration-[2200ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: `rotate(${state.rotation}deg)`,
              background:
                'conic-gradient(from 0deg, #592C49 0deg 45deg, #381B2E 45deg 90deg, #743459 90deg 135deg, #381B2E 135deg 180deg, #592C49 180deg 225deg, #381B2E 225deg 270deg, #743459 270deg 315deg, #381B2E 315deg 360deg)',
            }}
          >
            {/* Segment spokes */}
            {[0, 45, 90, 135].map((deg) => (
              <span
                key={deg}
                className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-velvetGold-300/25"
                style={{ transform: `translateX(-50%) rotate(${deg}deg)` }}
              />
            ))}

            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-velvetGold-300/70 bg-espresso-950 text-velvetGold-300 shadow-glowGold">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Prompt Display — hidden until wheel stops */}
        <div className="w-full rounded-2xl border border-roseGold-400/25 bg-espresso-950/75 p-4 text-center">
          <p className="font-poetic text-lg font-bold text-cream-100">
            {state.spinning
              ? 'العجلة بتلف... استنوا النتيجة ✨'
              : showPrompt && state.promptIndex !== null
                ? PROMPTS[state.promptIndex]
                : 'اضغطوا "لف العجلة" عشان يطلع سؤال أو تحدي'}
          </p>
        </div>
      </div>

      {/* Synced Answers — shown only after wheel settles */}
      {showPrompt && (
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
