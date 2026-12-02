'use client';

import { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

const ROWS = 6;
const COLS = 7;

type Cell = PersonaId | null;

interface Connect4State {
  board: Cell[][];
  turn: PersonaId;
  winner: PersonaId | 'draw' | null;
}

function emptyBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

function checkConnect4(board: Cell[][]): PersonaId | 'draw' | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
          if (board[nr][nc] === p) count += 1;
          else break;
        }
        if (count >= 4) return p;
      }
    }
  }

  return board[0].every(Boolean) ? 'draw' : null;
}

const INITIAL_STATE: Connect4State = {
  board: emptyBoard(),
  turn: 'p1',
  winner: null,
};

export function Connect4Game({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const [state, setState] = useState<Connect4State>(INITIAL_STATE);

  const { broadcastState } = useGameChannel<Connect4State>({
    gameId: 'connect-4',
    persona,
    onStateReceived: useCallback((incoming: Connect4State) => {
      setState(incoming);
    }, []),
    getStateForSync: () => state,
  });

  function dropInCol(col: number) {
    if (state.winner || state.turn !== persona) return;

    let targetRow = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (state.board[r][col] === null) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return;

    const nextBoard = state.board.map((row) => [...row]);
    nextBoard[targetRow][col] = persona;
    const winner = checkConnect4(nextBoard);
    const next: Connect4State = {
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
    const next: Connect4State = {
      board: emptyBoard(),
      turn: state.winner === 'p1' ? 'p2' : 'p1',
      winner: null,
    };
    setState(next);
    broadcastState(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-cream-200">
          {state.winner === 'draw'
            ? 'تعادل!'
            : state.winner
              ? `كسب ${APP_CONFIG.partners[state.winner].displayName}!`
              : state.turn === persona
                ? 'دورك — اختار عمود'
                : `دور ${APP_CONFIG.partners[state.turn].displayName}...`}
        </span>

        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1.5 rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3.5 py-1.5 text-xs text-cream-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>جولة جديدة</span>
        </button>
      </div>

      <div
        className="mx-auto max-w-[360px] rounded-3xl border border-roseGold-400/20 bg-espresso-950/85 p-3"
        dir="ltr"
      >
        <div className="grid grid-cols-7 gap-1.5">
          {state.board.map((row, rIdx) =>
            row.map((cell, cIdx) => (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                onClick={() => dropInCol(cIdx)}
                aria-label={`Column ${cIdx + 1}`}
                className="flex aspect-square items-center justify-center rounded-full border border-white/10 bg-espresso-900/90 p-1 transition-transform hover:scale-105"
              >
                <span
                  className={`h-full w-full rounded-full transition-all ${
                    cell === 'p1'
                      ? 'bg-velvetGold-400 shadow-[0_0_12px_rgba(244,197,132,0.6)]'
                      : cell === 'p2'
                        ? 'bg-roseGold-400 shadow-[0_0_12px_rgba(242,140,164,0.6)]'
                        : 'bg-espresso-950/80'
                  }`}
                />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
