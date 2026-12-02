'use client';

import { useCallback, useState } from 'react';
import {
  Coffee,
  Crown,
  Flame,
  Heart,
  Moon,
  Music,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

const CARD_ICONS = [
  { id: 'heart', Icon: Heart },
  { id: 'moon', Icon: Moon },
  { id: 'star', Icon: Star },
  { id: 'flame', Icon: Flame },
  { id: 'music', Icon: Music },
  { id: 'coffee', Icon: Coffee },
  { id: 'sparkles', Icon: Sparkles },
  { id: 'crown', Icon: Crown },
] as const;

interface MemoryCard {
  uid: number;
  iconId: string;
  matchedBy: PersonaId | null;
}

interface MemoryState {
  cards: MemoryCard[];
  flippedIndices: number[];
  turn: PersonaId;
  scores: Record<PersonaId, number>;
}

function createInitialDeck(): MemoryCard[] {
  const order = [0, 3, 5, 1, 7, 2, 4, 6, 2, 7, 0, 4, 6, 1, 5, 3];
  return order.map((iconIdx, uid) => ({
    uid,
    iconId: CARD_ICONS[iconIdx].id,
    matchedBy: null,
  }));
}

function createShuffledDeck(): MemoryCard[] {
  const pairs = [...CARD_ICONS, ...CARD_ICONS].map((item, idx) => ({
    uid: idx,
    iconId: item.id,
    matchedBy: null,
  }));
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs;
}

const INITIAL_STATE: MemoryState = {
  cards: createInitialDeck(),
  flippedIndices: [],
  turn: 'p1',
  scores: { p1: 0, p2: 0 },
};

export function MemoryMatchGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<MemoryState>(INITIAL_STATE);

  const { broadcastState } = useGameChannel<MemoryState>({
    gameId: 'memory-match',
    persona,
    onStateReceived: useCallback((incoming: MemoryState) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  function flipCard(idx: number) {
    if (state.turn !== persona) return;
    if (state.flippedIndices.length >= 2) return;
    if (state.flippedIndices.includes(idx) || state.cards[idx]?.matchedBy) return;

    const nextFlipped = [...state.flippedIndices, idx];
    const intermediate: MemoryState = {
      ...state,
      flippedIndices: nextFlipped,
    };
    setState(intermediate);
    broadcastState(intermediate);

    if (nextFlipped.length === 2) {
      const [firstIdx, secondIdx] = nextFlipped;
      const first = state.cards[firstIdx];
      const second = state.cards[secondIdx];

      if (first.iconId === second.iconId) {
        const nextCards = state.cards.map((c, cIdx) =>
          cIdx === firstIdx || cIdx === secondIdx ? { ...c, matchedBy: persona } : c
        );
        const nextScores = {
          ...state.scores,
          [persona]: state.scores[persona] + 1,
        };
        const resolved: MemoryState = {
          cards: nextCards,
          flippedIndices: [],
          turn: persona,
          scores: nextScores,
        };

        setTimeout(() => {
          setState(resolved);
          broadcastState(resolved);
          if (nextCards.every((c) => c.matchedBy !== null)) {
            triggerHeartShower(24);
            if (nextScores.p1 > nextScores.p2) onWin?.('p1');
            else if (nextScores.p2 > nextScores.p1) onWin?.('p2');
          }
        }, 450);
      } else {
        const resolved: MemoryState = {
          ...intermediate,
          flippedIndices: [],
          turn: persona === 'p1' ? 'p2' : 'p1',
        };
        setTimeout(() => {
          setState(resolved);
          broadcastState(resolved);
        }, 750);
      }
    }
  }

  function resetGame() {
    const next: MemoryState = {
      cards: createShuffledDeck(),
      flippedIndices: [],
      turn: 'p1',
      scores: { p1: 0, p2: 0 },
    };
    setState(next);
    broadcastState(next);
  }

  const allMatched = state.cards.every((c) => c.matchedBy !== null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-velvetGold-300 font-bold">
            {APP_CONFIG.partners.p1.displayName}: {state.scores.p1}
          </span>
          <span className="text-roseGold-300 font-bold">
            {APP_CONFIG.partners.p2.displayName}: {state.scores.p2}
          </span>
          <span className="text-cream-400">
            {allMatched
              ? 'خلصتوا اللوحة!'
              : state.turn === persona
                ? '• دورك'
                : `• دور ${APP_CONFIG.partners[state.turn].displayName}`}
          </span>
        </div>

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3.5 py-1.5 text-xs text-cream-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>إعادة خلط</span>
        </button>
      </div>

      <div className="mx-auto grid max-w-[320px] grid-cols-4 gap-2" dir="ltr">
        {state.cards.map((card, idx) => {
          const isOpen =
            card.matchedBy !== null || state.flippedIndices.includes(idx);
          const iconEntry = CARD_ICONS.find((i) => i.id === card.iconId);
          const IconComp = iconEntry?.Icon || Heart;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => flipCard(idx)}
              className={`flex aspect-square items-center justify-center rounded-2xl border transition-all ${
                card.matchedBy === 'p1'
                  ? 'border-velvetGold-400/60 bg-velvetGold-400/20 text-velvetGold-300'
                  : card.matchedBy === 'p2'
                    ? 'border-roseGold-400/60 bg-roseGold-400/20 text-roseGold-300'
                    : isOpen
                      ? 'border-roseGold-400/50 bg-espresso-800 text-cream-100'
                      : 'border-roseGold-400/15 bg-espresso-950/80 hover:border-roseGold-400/40'
              }`}
            >
              {isOpen ? (
                <IconComp className="h-6 w-6" />
              ) : (
                <Heart className="h-4 w-4 text-roseGold-400/30" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
