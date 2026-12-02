'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Eraser, Paintbrush, RotateCcw, Send } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';

interface StrokeSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

interface DrawingState {
  drawer: PersonaId;
  secretWord: string;
  guess: string;
  solved: boolean;
}

const WORDS = ['قلب', 'قمر', 'قهوة', 'وردة', 'نجمة', 'شاطئ', 'سينما', 'هدية'];

export function DuoDrawingGame({
  persona,
  onWin,
}: {
  persona: PersonaId;
  onWin?: (winner: PersonaId) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeBatchRef = useRef<StrokeSegment[]>([]);

  const [state, setState] = useState<DrawingState>({
    drawer: 'p1',
    secretWord: WORDS[0],
    guess: '',
    solved: false,
  });
  const [guessDraft, setGuessDraft] = useState('');
  const [brushColor, setBrushColor] = useState('#F28CA4');

  const drawSegmentsOnCanvas = useCallback((segments: StrokeSegment[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;

    for (const seg of segments) {
      ctx.strokeStyle = seg.color;
      ctx.beginPath();
      ctx.moveTo(seg.x0 * canvas.width, seg.y0 * canvas.height);
      ctx.lineTo(seg.x1 * canvas.width, seg.y1 * canvas.height);
      ctx.stroke();
    }
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const { broadcastState, broadcastEvent } = useGameChannel<DrawingState>({
    gameId: 'duo-drawing',
    persona,
    onStateReceived: useCallback((incoming: DrawingState) => {
      setState(incoming);
    }, []),
    onEventReceived: useCallback(
      (eventName: string, payload: unknown) => {
        if (eventName === 'strokes' && Array.isArray(payload)) {
          drawSegmentsOnCanvas(payload as StrokeSegment[]);
        } else if (eventName === 'clear') {
          clearCanvas();
        }
      },
      [drawSegmentsOnCanvas, clearCanvas]
    ),
    getStateForSync: () => state,
  });

  // Flush batched drawing strokes periodically for smooth realtime sync
  useEffect(() => {
    const timer = setInterval(() => {
      if (strokeBatchRef.current.length > 0) {
        const batch = [...strokeBatchRef.current];
        strokeBatchRef.current = [];
        broadcastEvent('strokes', batch);
      }
    }, 65);
    return () => clearInterval(timer);
  }, [broadcastEvent]);

  const isDrawer = state.drawer === persona;

  function getNormCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawer || state.solved) return;
    drawingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    lastPointRef.current = getNormCoords(e);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawer || !drawingRef.current || !lastPointRef.current) return;
    const nextPt = getNormCoords(e);
    const seg: StrokeSegment = {
      x0: lastPointRef.current.x,
      y0: lastPointRef.current.y,
      x1: nextPt.x,
      y1: nextPt.y,
      color: brushColor,
    };
    drawSegmentsOnCanvas([seg]);
    strokeBatchRef.current.push(seg);
    lastPointRef.current = nextPt;
  }

  function handlePointerUp() {
    drawingRef.current = false;
    lastPointRef.current = null;
  }

  function startNewRound() {
    clearCanvas();
    broadcastEvent('clear');
    const pool = WORDS.filter((w) => w !== state.secretWord);
    const nextWord = pool[Math.floor(Math.random() * pool.length)] || WORDS[0];
    const next: DrawingState = {
      drawer: state.drawer === 'p1' ? 'p2' : 'p1',
      secretWord: nextWord,
      guess: '',
      solved: false,
    };
    setState(next);
    setGuessDraft('');
    broadcastState(next);
  }

  function submitGuess(e: React.FormEvent) {
    e.preventDefault();
    if (!guessDraft.trim() || state.solved) return;
    const trimmed = guessDraft.trim();
    const matched = trimmed === state.secretWord;
    const next: DrawingState = {
      ...state,
      guess: trimmed,
      solved: matched,
    };
    setState(next);
    broadcastState(next);
    if (matched) {
      triggerHeartShower(22);
      onWin?.(persona);
    }
  }

  function approveGuess() {
    const next: DrawingState = { ...state, solved: true };
    setState(next);
    broadcastState(next);
    triggerHeartShower(22);
    onWin?.(state.drawer === 'p1' ? 'p2' : 'p1');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Paintbrush className="h-4 w-4 text-roseGold-300" />
          <span className="font-semibold text-cream-100">
            {isDrawer
              ? `ارسم: "${state.secretWord}"`
              : `${APP_CONFIG.partners[state.drawer].displayName} بيرسم.. خمن الكلمة!`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isDrawer && (
            <>
              {['#F28CA4', '#F4C584', '#FDF4F5'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBrushColor(c)}
                  className={`h-5 w-5 rounded-full border ${
                    brushColor === c ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  clearCanvas();
                  broadcastEvent('clear');
                }}
                className="rounded-full border border-white/10 bg-espresso-950/75 p-1.5 text-cream-400 hover:text-cream-100"
                title="مسح اللوحة"
              >
                <Eraser className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={startNewRound}
            className="inline-flex items-center gap-1 rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3 py-1.5 text-xs text-cream-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>تبديل الدور</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={260}
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="w-full h-56 rounded-2xl border border-roseGold-400/20 bg-espresso-950/90 cursor-crosshair"
      />

      {state.solved ? (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-center text-xs font-bold text-emerald-300">
          صح برافو! الكلمة كانت &quot;{state.secretWord}&quot;
        </div>
      ) : isDrawer ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-espresso-950/60 p-3 text-xs">
          <span className="text-cream-200">
            آخر تخمين: <strong>{state.guess || 'لسه مفيش'}</strong>
          </span>
          {state.guess && (
            <button
              type="button"
              onClick={approveGuess}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-3 py-1 text-emerald-300 font-bold"
            >
              <Check className="h-3.5 w-3.5" />
              <span>قريبة جداً / صح</span>
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={submitGuess} className="flex gap-2">
          <input
            type="text"
            value={guessDraft}
            onChange={(e) => setGuessDraft(e.target.value)}
            placeholder="اكتبوا تخمينكم هنا..."
            className="flex-1 rounded-2xl border border-roseGold-400/20 bg-espresso-950/80 px-4 py-2 text-sm text-cream-100 placeholder:text-cream-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-l from-roseGold-400 to-velvetGold-400 px-4 py-2 text-xs font-bold text-espresso-950"
          >
            <Send className="h-3.5 w-3.5" />
            <span>خمن</span>
          </button>
        </form>
      )}
    </div>
  );
}
