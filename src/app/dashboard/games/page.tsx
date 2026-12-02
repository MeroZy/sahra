'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  CircleDot,
  Dices,
  Disc3,
  Grid2x2,
  Handshake,
  Layers,
  Paintbrush,
  Trophy,
  Zap,
} from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { readClientPersona, safeGetStorage, safeSetStorage } from '@/lib/client-auth';
import { SectionSkeleton } from '@/components/ui/SectionSkeleton';
import { FortuneWheelGame } from '@/components/games/FortuneWheelGame';
import { XoDuelGame } from '@/components/games/XoDuelGame';
import { RpsShowdownGame } from '@/components/games/RpsShowdownGame';
import { ReactionDuelGame } from '@/components/games/ReactionDuelGame';
import { Connect4Game } from '@/components/games/Connect4Game';
import { MemoryMatchGame } from '@/components/games/MemoryMatchGame';
import { DuoDrawingGame } from '@/components/games/DuoDrawingGame';

type GameId =
  | 'wheel'
  | 'drawing'
  | 'rps'
  | 'reaction'
  | 'connect4'
  | 'xo'
  | 'memory';

const GAMES_LIST: Array<{ id: GameId; title: string; icon: typeof Disc3 }> = [
  { id: 'wheel', title: 'عجلة الحظ', icon: Disc3 },
  { id: 'drawing', title: 'رسم وتخمين', icon: Paintbrush },
  { id: 'rps', title: 'حجر ورقة مقص', icon: Handshake },
  { id: 'reaction', title: 'سرعة رد الفعل', icon: Zap },
  { id: 'connect4', title: 'Connect 4', icon: CircleDot },
  { id: 'xo', title: 'XO 5×5', icon: Grid2x2 },
  { id: 'memory', title: 'Memory Match', icon: Layers },
];

export default function GamesHubPage() {
  // Server-safe default state to prevent SSR hydration mismatch (Blueprint Rule 2C)
  const [persona, setPersona] = useState<PersonaId>('p1');
  const [activeGame, setActiveGame] = useState<GameId>('wheel');
  const [scores, setScores] = useState<Record<PersonaId, number>>({ p1: 0, p2: 0 });

  useEffect(() => {
    const storedPersona = readClientPersona();
    if (storedPersona) setPersona(storedPersona);

    const savedGame = safeGetStorage('sahra_active_game') as GameId | null;
    if (savedGame && GAMES_LIST.some((g) => g.id === savedGame)) {
      setActiveGame(savedGame);
    }

    const savedScores = safeGetStorage('sahra_game_scores');
    if (savedScores) {
      try {
        const parsed = JSON.parse(savedScores) as Record<PersonaId, number>;
        if (typeof parsed.p1 === 'number' && typeof parsed.p2 === 'number') {
          setScores(parsed);
        }
      } catch {
        // Ignore corrupt JSON
      }
    }
  }, []);

  function selectGame(id: GameId) {
    setActiveGame(id);
    safeSetStorage('sahra_active_game', id);
  }

  function handleWin(winner: PersonaId) {
    setScores((prev) => {
      const next = { ...prev, [winner]: prev[winner] + 1 };
      safeSetStorage('sahra_game_scores', JSON.stringify(next));
      return next;
    });
  }

  return (
    <SectionSkeleton
      section="games"
      title="ضحكنا وتحدياتنا لايف"
      subtitle="اختاروا لعبة والعبوها سوا في نفس اللحظة."
      icon={Dices}
      accent="gold"
    >
      <div className="space-y-5">
        {/* Scoreboard + Soccer Pool Link */}
        <div className="lounge-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-velvetGold-400/30 bg-velvetGold-400/10 text-velvetGold-300">
              <Trophy className="h-5 w-5" />
            </span>
            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <span className="font-bold text-velvetGold-300">
                {APP_CONFIG.partners.p1.displayName}: {scores.p1}
              </span>
              <span className="text-cream-600">•</span>
              <span className="font-bold text-roseGold-300">
                {APP_CONFIG.partners.p2.displayName}: {scores.p2}
              </span>
            </div>
          </div>

          <Link
            href="/soccer-pool"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-velvetGold-400 to-roseGold-400 px-4 py-2 text-xs font-bold text-espresso-950 shadow-glowGold transition-all hover:brightness-105"
          >
            <Dices className="h-3.5 w-3.5" />
            <span>افتحوا Soccer Pool</span>
          </Link>
        </div>

        {/* Game Switcher Pills */}
        <div className="flex flex-wrap gap-2">
          {GAMES_LIST.map((game) => {
            const Icon = game.icon;
            const active = activeGame === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => selectGame(game.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-velvetGold-400/45 bg-velvetGold-400/15 text-velvetGold-300 shadow-glowGold'
                    : 'border-roseGold-400/15 bg-espresso-900/75 text-cream-400 hover:text-cream-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{game.title}</span>
              </button>
            );
          })}
        </div>

        {/* Active Game Stage */}
        <div className="lounge-surface-rose rounded-3xl p-5 sm:p-6">
          {activeGame === 'wheel' && (
            <FortuneWheelGame persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'drawing' && (
            <DuoDrawingGame persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'rps' && (
            <RpsShowdownGame persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'reaction' && (
            <ReactionDuelGame persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'connect4' && (
            <Connect4Game persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'xo' && (
            <XoDuelGame persona={persona} onWin={handleWin} />
          )}
          {activeGame === 'memory' && (
            <MemoryMatchGame persona={persona} onWin={handleWin} />
          )}
        </div>
      </div>
    </SectionSkeleton>
  );
}
