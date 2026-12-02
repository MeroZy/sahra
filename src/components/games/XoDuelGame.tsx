'use client';

import { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

type Cell = PersonaId | null;

interface XoState {
  board: Cell[];
  turn: PersonaId;
  winner: PersonaId | 'draw' | null;
}

const SIZE = 5;

function checkWinner(board: Cell[]): PersonaId | 'draw' | null {
  const dirs = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const player = board[r * SIZE + c];
      if (!player) continue;

      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
          if (board[nr * SIZE + nc] === player) count += 1;
          else break;
        }
        if (count >= 4) return player;
      }
    }
  }

  return board.every(Boolean) ? 'draw' : null;
}

const INITIAL_STATE: XoState = {
  board: Array(SIZE * SIZE).fill(null),
  turn: 'p1',
  winner: null,
};

export function XoDuelGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<XoState>(INITIAL_STATE);

  const { broadcastState } = useGameChannel<XoState>({
    gameId: 'xo-5x5',
    persona,
    onStateReceived: useCallback((incoming: XoState) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  function playCell(idx: number) {
    if (state.winner || state.board[idx] !== null || state.turn !== persona) return;

    const nextBoard = [...state.board];
    nextBoard[idx] = persona;
    const winner = checkWinner(nextBoard);
    const next: XoState = {
      board: nextBoard,
      turn: persona === 'p1' ? 'p2' : 'p1',
      winner,
    };

    setState(next);
    broadcastState(next);

    if (winner && winner !== 'draw') {
      triggerHeartShower(22);
      onWin?.(winner);
    }
  }

  function resetGame() {
    const next: XoState = {
      board: Array(SIZE * SIZE).fill(null),
      turn: state.winner === 'p1' ? 'p2' : 'p1',
      winner: null,
    };
    setState(next);
    broadcastState(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="font-semibold text-cream-200">
          {state.winner === 'draw'
            ? 'تعادل حلو!'
            : state.winner
              ? `كسب ${APP_CONFIG.partners[state.winner].displayName}!`
              : state.turn === persona
                ? 'دورك دلوقتي (اجمع 4 في صف)'
                : `دور ${APP_CONFIG.partners[state.turn].displayName}...`}
        </p>

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3.5 py-1.5 text-xs text-cream-200 hover:border-roseGold-400/45"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>جولة جديدة</span>
        </button>
      </div>

      <div
        className="mx-auto grid max-w-[320px] grid-cols-5 gap-2"
        dir="ltr"
      >
        {state.board.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => playCell(idx)}
            className={`flex aspect-square items-center justify-center rounded-xl border text-lg font-extrabold transition-all ${
              cell === 'p1'
                ? 'border-velvetGold-400/50 bg-velvetGold-400/15 text-velvetGold-300'
                : cell === 'p2'
                  ? 'border-roseGold-400/50 bg-roseGold-400/15 text-roseGold-300'
                  : 'border-roseGold-400/15 bg-espresso-950/75 hover:border-roseGold-400/40'
            }`}
          >
            {cell === 'p1' ? 'X' : cell === 'p2' ? 'O' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}
