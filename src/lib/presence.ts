'use client';

import { useEffect, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase';
import type { PersonaId } from '@/lib/constants';

export interface PresenceSnapshot {
  partnerOnline: boolean;
  partnerSection: string | null;
  selfOnline: boolean;
}

interface PresenceMeta {
  persona: PersonaId;
  section: string;
  updatedAt: number;
}

const CHANNEL_NAME = 'game:site-presence';

let activeChannel: RealtimeChannel | null = null;
let refCount = 0;
let currentSelfPersona: PersonaId | null = null;
let currentSection = 'dashboard';
let latestSnapshot: PresenceSnapshot = {
  partnerOnline: false,
  partnerSection: null,
  selfOnline: false,
};

const listeners = new Set<(snapshot: PresenceSnapshot) => void>();
let healthInterval: ReturnType<typeof setInterval> | null = null;
let lifecycleBound = false;

function emit(next: PresenceSnapshot) {
  latestSnapshot = next;
  listeners.forEach((cb) => cb(next));
}

function syncFromChannel() {
  if (!activeChannel || !currentSelfPersona) return;
  const state = activeChannel.presenceState<PresenceMeta>();
  const partnerId: PersonaId = currentSelfPersona === 'p1' ? 'p2' : 'p1';

  let partnerOnline = false;
  let partnerSection: string | null = null;
  let selfOnline = false;

  for (const entries of Object.values(state)) {
    for (const item of entries) {
      if (item.persona === partnerId) {
        partnerOnline = true;
        partnerSection = item.section || 'dashboard';
      }
      if (item.persona === currentSelfPersona) {
        selfOnline = true;
      }
    }
  }

  emit({ partnerOnline, partnerSection, selfOnline });
}

function trackCurrentPresence() {
  if (!activeChannel || !currentSelfPersona) return;
  activeChannel
    .track({
      persona: currentSelfPersona,
      section: currentSection,
      updatedAt: Date.now(),
    })
    .catch(() => {});
}

function destroyChannel() {
  const supabase = getSupabaseBrowserClient();
  if (activeChannel && supabase) {
    supabase.removeChannel(activeChannel).catch(() => {});
  }
  activeChannel = null;
}

function ensureChannel() {
  if (!isSupabaseConfigured() || !currentSelfPersona) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  if (activeChannel) {
    const state = (activeChannel as unknown as { state?: string }).state;
    if (state === 'closed' || state === 'errored') {
      destroyChannel();
    } else {
      return;
    }
  }

  const channel = supabase.channel(CHANNEL_NAME, {
    config: {
      presence: {
        key: currentSelfPersona,
      },
    },
  });

  channel
    .on('presence', { event: 'sync' }, syncFromChannel)
    .on('presence', { event: 'join' }, syncFromChannel)
    .on('presence', { event: 'leave' }, syncFromChannel)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        trackCurrentPresence();
      }
    });

  activeChannel = channel;
}

function handleRecovery() {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return;
  }
  ensureChannel();
  trackCurrentPresence();
  syncFromChannel();
}

function bindLifecycle() {
  if (lifecycleBound || typeof window === 'undefined') return;
  lifecycleBound = true;

  window.addEventListener('focus', handleRecovery);
  window.addEventListener('pageshow', handleRecovery);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      handleRecovery();
    }
  });

  healthInterval = setInterval(() => {
    if (refCount <= 0) return;
    if (!activeChannel) {
      ensureChannel();
      return;
    }
    const state = (activeChannel as unknown as { state?: string }).state;
    if (state === 'closed' || state === 'errored') {
      destroyChannel();
      ensureChannel();
    }
  }, 4000);
}

function unbindLifecycleIfUnused() {
  if (refCount > 0) return;
  if (healthInterval) {
    clearInterval(healthInterval);
    healthInterval = null;
  }
  if (typeof window !== 'undefined' && lifecycleBound) {
    window.removeEventListener('focus', handleRecovery);
    window.removeEventListener('pageshow', handleRecovery);
    lifecycleBound = false;
  }
  destroyChannel();
  latestSnapshot = {
    partnerOnline: false,
    partnerSection: null,
    selfOnline: false,
  };
}

export function useSitePresence(persona: PersonaId | null, section: string): PresenceSnapshot {
  const [snapshot, setSnapshot] = useState<PresenceSnapshot>(latestSnapshot);

  useEffect(() => {
    if (!persona) return;

    currentSelfPersona = persona;
    currentSection = section;
    refCount += 1;
    listeners.add(setSnapshot);

    bindLifecycle();
    ensureChannel();
    trackCurrentPresence();
    setSnapshot(latestSnapshot);

    return () => {
      listeners.delete(setSnapshot);
      refCount = Math.max(0, refCount - 1);
      unbindLifecycleIfUnused();
    };
  }, [persona, section]);

  return snapshot;
}

export function formatSectionLabel(section: string | null): string {
  switch (section) {
    case 'cinema':
      return 'في السينما';
    case 'bucket-list':
      return 'في قائمة الأحلام';
    case 'games':
      return 'في ركن الألعاب';
    case 'soccer-pool':
      return 'في Soccer Pool';
    case 'scratch':
      return 'في كروت الخدش';
    case 'dashboard':
    default:
      return 'في الرئيسية';
  }
}
