'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { Dices, RotateCcw } from 'lucide-react';
import { APP_CONFIG, type PersonaId } from '@/lib/constants';
import { readClientPersona } from '@/lib/client-auth';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase';
import { useGameChannel } from '@/hooks/useGameChannel';
import { triggerHeartShower } from '@/lib/romantic-effects';
import { SectionSkeleton } from '@/components/ui/SectionSkeleton';

const PITCH_W = 640;
const PITCH_H = 380;
const GOAL_TOP = 125;
const GOAL_BOTTOM = 255;

interface PieceSnapshot {
  id: string;
  team: PersonaId | 'ball';
  x: number;
  y: number;
}

interface SoccerPoolState {
  scores: Record<PersonaId, number>;
  turn: PersonaId;
  pieces: PieceSnapshot[];
}

function createInitialPieces(): PieceSnapshot[] {
  return [
    { id: 'p1-0', team: 'p1', x: 110, y: PITCH_H / 2 },
    { id: 'p1-1', team: 'p1', x: 205, y: PITCH_H / 2 - 75 },
    { id: 'p1-2', team: 'p1', x: 205, y: PITCH_H / 2 + 75 },
    { id: 'p2-0', team: 'p2', x: PITCH_W - 110, y: PITCH_H / 2 },
    { id: 'p2-1', team: 'p2', x: PITCH_W - 205, y: PITCH_H / 2 - 75 },
    { id: 'p2-2', team: 'p2', x: PITCH_W - 205, y: PITCH_H / 2 + 75 },
    { id: 'ball', team: 'ball', x: PITCH_W / 2, y: PITCH_H / 2 },
  ];
}

const INITIAL_POOL_STATE: SoccerPoolState = {
  scores: { p1: 0, p2: 0 },
  turn: 'p1',
  pieces: createInitialPieces(),
};

export default function SoccerPoolPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const bodiesMapRef = useRef<Map<string, Matter.Body>>(new Map());
  const dragRef = useRef<{
    pieceId: string;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);

  const [persona, setPersona] = useState<PersonaId>('p1');
  const [poolState, setPoolState] = useState<SoccerPoolState>(INITIAL_POOL_STATE);
  const [goalBanner, setGoalBanner] = useState<string | null>(null);
  const stateRef = useRef(poolState);
  stateRef.current = poolState;

  useEffect(() => {
    const stored = readClientPersona();
    if (stored) setPersona(stored);
  }, []);

  const persistSession = useCallback(async (nextState: SoccerPoolState) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) return;
    await supabase.from('game_sessions').upsert({
      id: 'soccer-pool',
      state: nextState,
      updated_at: new Date().toISOString(),
    });
  }, []);

  const applyPositionsToBodies = useCallback((pieces: PieceSnapshot[]) => {
    for (const snap of pieces) {
      const body = bodiesMapRef.current.get(snap.id);
      if (body) {
        Matter.Body.setPosition(body, { x: snap.x, y: snap.y });
        Matter.Body.setVelocity(body, { x: 0, y: 0 });
      }
    }
  }, []);

  const { broadcastState, broadcastEvent } = useGameChannel<SoccerPoolState>({
    gameId: 'soccer-pool',
    persona,
    onStateReceived: useCallback(
      (incoming: SoccerPoolState) => {
        setPoolState(incoming);
        applyPositionsToBodies(incoming.pieces);
      },
      [applyPositionsToBodies]
    ),
    onEventReceived: useCallback((eventName: string, payload: unknown) => {
      if (eventName === 'flick' && payload && typeof payload === 'object') {
        const { pieceId, vx, vy } = payload as {
          pieceId: string;
          vx: number;
          vy: number;
        };
        const body = bodiesMapRef.current.get(pieceId);
        if (body) {
          Matter.Body.setVelocity(body, { x: vx, y: vy });
        }
      }
    }, []),
    getStateForSync: () => stateRef.current,
  });

  // Load persisted session from Supabase if configured
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) return;

    void supabase
      .from('game_sessions')
      .select('state')
      .eq('id', 'soccer-pool')
      .maybeSingle()
      .then(({ data }) => {
        const saved = data?.state as SoccerPoolState | undefined;
        if (saved && Array.isArray(saved.pieces)) {
          setPoolState(saved);
          applyPositionsToBodies(saved.pieces);
        }
      });
  }, [applyPositionsToBodies]);

  // Setup Matter.js physics world & render loop
  useEffect(() => {
    const engine = Matter.Engine.create({ gravity: { x: 0, y: 0 } });
    engineRef.current = engine;

    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: 0.85,
      friction: 0,
    };

    const topWall = Matter.Bodies.rectangle(PITCH_W / 2, -10, PITCH_W, 20, wallOpts);
    const bottomWall = Matter.Bodies.rectangle(PITCH_W / 2, PITCH_H + 10, PITCH_W, 20, wallOpts);
    const leftTop = Matter.Bodies.rectangle(-10, GOAL_TOP / 2, 20, GOAL_TOP, wallOpts);
    const leftBottom = Matter.Bodies.rectangle(
      -10,
      GOAL_BOTTOM + (PITCH_H - GOAL_BOTTOM) / 2,
      20,
      PITCH_H - GOAL_BOTTOM,
      wallOpts
    );
    const rightTop = Matter.Bodies.rectangle(PITCH_W + 10, GOAL_TOP / 2, 20, GOAL_TOP, wallOpts);
    const rightBottom = Matter.Bodies.rectangle(
      PITCH_W + 10,
      GOAL_BOTTOM + (PITCH_H - GOAL_BOTTOM) / 2,
      20,
      PITCH_H - GOAL_BOTTOM,
      wallOpts
    );

    const bodyMap = new Map<string, Matter.Body>();
    const dynamicBodies: Matter.Body[] = [];

    for (const snap of stateRef.current.pieces) {
      const isBall = snap.team === 'ball';
      const body = Matter.Bodies.circle(snap.x, snap.y, isBall ? 13 : 20, {
        restitution: 0.9,
        frictionAir: isBall ? 0.022 : 0.032,
        friction: 0.005,
        density: isBall ? 0.0012 : 0.0028,
        label: snap.id,
      });
      bodyMap.set(snap.id, body);
      dynamicBodies.push(body);
    }

    bodiesMapRef.current = bodyMap;
    Matter.Composite.add(engine.world, [
      topWall,
      bottomWall,
      leftTop,
      leftBottom,
      rightTop,
      rightBottom,
      ...dynamicBodies,
    ]);

    let animId = 0;
    let settledCounter = 0;
    let wasMoving = false;

    const stepLoop = () => {
      Matter.Engine.update(engine, 1000 / 60);

      const ball = bodyMap.get('ball');
      if (ball) {
        // Check goals
        if (ball.position.x < 6 && ball.position.y > GOAL_TOP && ball.position.y < GOAL_BOTTOM) {
          const nextPieces = createInitialPieces();
          const nextScores = {
            ...stateRef.current.scores,
            p2: stateRef.current.scores.p2 + 1,
          };
          const next: SoccerPoolState = {
            scores: nextScores,
            turn: 'p1',
            pieces: nextPieces,
          };
          setPoolState(next);
          applyPositionsToBodies(nextPieces);
          setGoalBanner(`جووول لـ ${APP_CONFIG.partners.p2.displayName}!`);
          setTimeout(() => setGoalBanner(null), 2000);
          triggerHeartShower(26);
          broadcastState(next);
          void persistSession(next);
        } else if (
          ball.position.x > PITCH_W - 6 &&
          ball.position.y > GOAL_TOP &&
          ball.position.y < GOAL_BOTTOM
        ) {
          const nextPieces = createInitialPieces();
          const nextScores = {
            ...stateRef.current.scores,
            p1: stateRef.current.scores.p1 + 1,
          };
          const next: SoccerPoolState = {
            scores: nextScores,
            turn: 'p2',
            pieces: nextPieces,
          };
          setPoolState(next);
          applyPositionsToBodies(nextPieces);
          setGoalBanner(`جووول لـ ${APP_CONFIG.partners.p1.displayName}!`);
          setTimeout(() => setGoalBanner(null), 2000);
          triggerHeartShower(26);
          broadcastState(next);
          void persistSession(next);
        }
      }

      // Check if pieces settled after a shot
      let moving = false;
      for (const b of dynamicBodies) {
        if (b.speed > 0.15) moving = true;
        // Clamp inside pitch bounds except goal mouth
        if (b.label !== 'ball') {
          const cx = Math.max(20, Math.min(PITCH_W - 20, b.position.x));
          const cy = Math.max(20, Math.min(PITCH_H - 20, b.position.y));
          if (cx !== b.position.x || cy !== b.position.y) {
            Matter.Body.setPosition(b, { x: cx, y: cy });
          }
        }
      }

      if (moving) {
        wasMoving = true;
        settledCounter = 0;
      } else if (wasMoving) {
        settledCounter += 1;
        if (settledCounter === 12) {
          wasMoving = false;
          const snapshots: PieceSnapshot[] = stateRef.current.pieces.map((p) => {
            const body = bodyMap.get(p.id);
            return {
              ...p,
              x: body ? Math.round(body.position.x) : p.x,
              y: body ? Math.round(body.position.y) : p.y,
            };
          });
          const next: SoccerPoolState = {
            ...stateRef.current,
            pieces: snapshots,
          };
          setPoolState(next);
          void persistSession(next);
        }
      }

      // Draw pitch
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, PITCH_W, PITCH_H);

        // Pitch surface
        ctx.fillStyle = '#181018';
        ctx.fillRect(0, 0, PITCH_W, PITCH_H);

        // Center line & circle
        ctx.strokeStyle = 'rgba(242, 140, 164, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PITCH_W / 2, 12);
        ctx.lineTo(PITCH_W / 2, PITCH_H - 12);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(PITCH_W / 2, PITCH_H / 2, 54, 0, Math.PI * 2);
        ctx.stroke();

        // Goals
        ctx.strokeStyle = '#F4C584';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(2, GOAL_TOP);
        ctx.lineTo(2, GOAL_BOTTOM);
        ctx.stroke();

        ctx.strokeStyle = '#F28CA4';
        ctx.beginPath();
        ctx.moveTo(PITCH_W - 2, GOAL_TOP);
        ctx.lineTo(PITCH_W - 2, GOAL_BOTTOM);
        ctx.stroke();

        // Aim sling
        if (dragRef.current) {
          const d = dragRef.current;
          ctx.strokeStyle = 'rgba(253, 244, 245, 0.75)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(d.startX, d.startY);
          ctx.lineTo(d.currX, d.currY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Pieces & ball
        for (const snap of stateRef.current.pieces) {
          const b = bodyMap.get(snap.id);
          if (!b) continue;
          const r = snap.team === 'ball' ? 13 : 20;

          ctx.beginPath();
          ctx.arc(b.position.x, b.position.y, r, 0, Math.PI * 2);
          if (snap.team === 'p1') {
            ctx.fillStyle = APP_CONFIG.partners.p1.accentHex;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#FDF4F5';
            ctx.stroke();
          } else if (snap.team === 'p2') {
            ctx.fillStyle = APP_CONFIG.partners.p2.accentHex;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#FDF4F5';
            ctx.stroke();
          } else {
            ctx.fillStyle = '#FDF4F5';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#F28CA4';
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(stepLoop);
    };

    animId = requestAnimationFrame(stepLoop);

    return () => {
      cancelAnimationFrame(animId);
      Matter.Engine.clear(engine);
    };
  }, [applyPositionsToBodies, broadcastState, persistSession]);

  function getPitchCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * PITCH_W,
      y: ((e.clientY - rect.top) / rect.height) * PITCH_H,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (poolState.turn !== persona) return;
    const pt = getPitchCoords(e);

    for (const snap of poolState.pieces) {
      if (snap.team !== persona) continue;
      const b = bodiesMapRef.current.get(snap.id);
      if (!b) continue;
      const dist = Math.hypot(pt.x - b.position.x, pt.y - b.position.y);
      if (dist <= 26) {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
          pieceId: snap.id,
          startX: b.position.x,
          startY: b.position.y,
          currX: pt.x,
          currY: pt.y,
        };
        break;
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current) return;
    const pt = getPitchCoords(e);
    dragRef.current.currX = pt.x;
    dragRef.current.currY = pt.y;
  }

  function handlePointerUp() {
    if (!dragRef.current) return;
    const d = dragRef.current;
    dragRef.current = null;

    const dx = d.startX - d.currX;
    const dy = d.startY - d.currY;
    const power = Math.min(22, Math.hypot(dx, dy) * 0.22);
    if (power < 1.2) return;

    const angle = Math.atan2(dy, dx);
    const vx = Math.cos(angle) * power;
    const vy = Math.sin(angle) * power;

    const body = bodiesMapRef.current.get(d.pieceId);
    if (body) {
      Matter.Body.setVelocity(body, { x: vx, y: vy });
    }

    const nextTurn: PersonaId = persona === 'p1' ? 'p2' : 'p1';
    const nextState: SoccerPoolState = {
      ...stateRef.current,
      turn: nextTurn,
    };
    setPoolState(nextState);
    broadcastEvent('flick', { pieceId: d.pieceId, vx, vy });
    broadcastState(nextState);
  }

  function resetMatch() {
    const next: SoccerPoolState = {
      scores: { p1: 0, p2: 0 },
      turn: 'p1',
      pieces: createInitialPieces(),
    };
    setPoolState(next);
    applyPositionsToBodies(next.pieces);
    broadcastState(next);
    void persistSession(next);
  }

  return (
    <SectionSkeleton
      section="soccer-pool"
      title="Soccer Pool"
      subtitle="اسحبوا القطعة لورا وسيبوها عشان تضرب الكورة في المرمى."
      icon={Dices}
      accent="gold"
    >
      <div className="lounge-surface-rose rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-4">
            <span className="font-bold text-velvetGold-300">
              {APP_CONFIG.partners.p1.displayName}: {poolState.scores.p1}
            </span>
            <span className="text-cream-600">VS</span>
            <span className="font-bold text-roseGold-300">
              {APP_CONFIG.partners.p2.displayName}: {poolState.scores.p2}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-roseGold-400/25 bg-espresso-950/75 px-3 py-1 text-xs text-cream-200">
              {poolState.turn === persona
                ? 'دورك تضرب دلوقتي'
                : `دور ${APP_CONFIG.partners[poolState.turn].displayName}`}
            </span>
            <button
              type="button"
              onClick={resetMatch}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-espresso-950/75 px-3 py-1.5 text-xs text-cream-200 hover:border-roseGold-400/40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ماتش جديد</span>
            </button>
          </div>
        </div>

        {goalBanner && (
          <div className="rounded-2xl border border-velvetGold-400/45 bg-velvetGold-400/15 py-2 text-center font-poetic text-lg font-bold text-velvetGold-300">
            {goalBanner}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-roseGold-400/25 bg-espresso-950">
          <canvas
            ref={canvasRef}
            width={PITCH_W}
            height={PITCH_H}
            style={{ touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="w-full h-auto block cursor-grab active:cursor-grabbing"
          />
        </div>
      </div>
    </SectionSkeleton>
  );
}
