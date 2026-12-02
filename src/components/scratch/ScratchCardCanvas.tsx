'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw, Sparkles } from 'lucide-react';
import {
  triggerHeartBurstFromElement,
  triggerHeartShower,
} from '@/lib/romantic-effects';

interface ScratchCardCanvasProps {
  title: string;
  secretText: string;
  category?: string | null;
  revealed: boolean;
  onReveal: () => void;
}

export function ScratchCardCanvas({
  title,
  secretText,
  category,
  revealed,
  onReveal,
}: ScratchCardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef(false);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;

  const [localRevealed, setLocalRevealed] = useState(revealed);

  useEffect(() => {
    setLocalRevealed(revealed);
  }, [revealed]);

  const drawFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;

    const width = box.clientWidth || 300;
    const height = box.clientHeight || 190;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#D99E57');
    grad.addColorStop(0.45, '#F4C584');
    grad.addColorStop(0.7, '#E8A598');
    grad.addColorStop(1, '#B84B68');

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sparkle dots on foil
    ctx.fillStyle = 'rgba(255, 250, 244, 0.35)';
    for (let i = 0; i < 28; i++) {
      const rx = ((i * 73) % 97) / 97;
      const ry = ((i * 41) % 89) / 89;
      ctx.beginPath();
      ctx.arc(rx * width, ry * height, (i % 3) + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(19, 10, 16, 0.85)';
    ctx.font = 'bold 16px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('امسحوا هنا لاكتشاف المفاجأة ✨', width / 2, height / 2);
  }, []);

  useEffect(() => {
    if (!localRevealed) {
      drawFoil();
    }
  }, [localRevealed, drawFoil]);

  function checkRevealRatio() {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 16;
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 128) transparent += 1;
    }
    const sampled = data.length / (4 * step);
    if (sampled > 0 && transparent / sampled >= 0.42) {
      setLocalRevealed(true);
      triggerHeartBurstFromElement(boxRef.current, 12);
      triggerHeartShower(24);
      onReveal();
    }
  }

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas || localRevealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  return (
    <div className="lounge-surface-rose flex flex-col justify-between rounded-3xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-semibold text-velvetGold-300">
            {category || 'مفاجأة خاصة'}
          </span>
          <h3 className="font-poetic text-lg font-bold text-cream-100">
            {title}
          </h3>
        </div>
        {localRevealed && (
          <button
            type="button"
            onClick={() => setLocalRevealed(false)}
            title="إعادة التغطية"
            className="rounded-full border border-roseGold-400/25 bg-espresso-950/70 p-2 text-cream-400 hover:text-roseGold-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div
        ref={boxRef}
        className="relative min-h-[180px] overflow-hidden rounded-2xl border border-roseGold-400/25 bg-espresso-950/85 p-5 flex flex-col items-center justify-center text-center"
      >
        <Heart className="mb-2 h-5 w-5 fill-roseGold-400 text-roseGold-300" />
        <p className="font-poetic text-base leading-relaxed text-cream-100">
          {secretText}
        </p>

        {!localRevealed && (
          <canvas
            ref={canvasRef}
            style={{ touchAction: 'none' }}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              if (!drawingRef.current) return;
              drawingRef.current = false;
              checkRevealRatio();
            }}
            className="absolute inset-0 h-full w-full cursor-pointer rounded-2xl"
          />
        )}
      </div>

      {!localRevealed && (
        <button
          type="button"
          onClick={() => {
            setLocalRevealed(true);
            triggerHeartBurstFromElement(boxRef.current, 10);
            onReveal();
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-velvetGold-400/25 bg-velvetGold-400/10 py-1.5 text-[11px] font-semibold text-velvetGold-300 hover:bg-velvetGold-400/20"
        >
          <Sparkles className="h-3 w-3" />
          <span>كشف سريع</span>
        </button>
      )}
    </div>
  );
}
