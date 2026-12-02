'use client';

type BurstListener = (x: number, y: number, count?: number) => void;
type ShowerListener = (count?: number) => void;

const burstListeners = new Set<BurstListener>();
const showerListeners = new Set<ShowerListener>();

export function subscribeHeartBurst(listener: BurstListener): () => void {
  burstListeners.add(listener);
  return () => {
    burstListeners.delete(listener);
  };
}

export function subscribeHeartShower(listener: ShowerListener): () => void {
  showerListeners.add(listener);
  return () => {
    showerListeners.delete(listener);
  };
}

export function triggerHeartBurstAt(x: number, y: number, count = 7): void {
  burstListeners.forEach((fn) => fn(x, y, count));
}

export function triggerHeartBurstFromElement(el: HTMLElement | null, count = 8): void {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  triggerHeartBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
}

export function triggerHeartShower(count = 28): void {
  showerListeners.forEach((fn) => fn(count));
}
