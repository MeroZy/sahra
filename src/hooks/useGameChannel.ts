'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase';
import type { PersonaId } from '@/lib/constants';

export interface GamePacket<TState = unknown> {
  type: 'state' | 'event' | 'request_sync';
  sender: PersonaId;
  seq: number;
  payload?: TState;
  eventName?: string;
}

interface UseGameChannelOptions<TState> {
  gameId: string;
  persona: PersonaId;
  onStateReceived: (state: TState, sender: PersonaId, seq: number) => void;
  onEventReceived?: (eventName: string, payload: unknown, sender: PersonaId) => void;
  getStateForSync?: () => TState;
}

export function useGameChannel<TState>({
  gameId,
  persona,
  onStateReceived,
  onEventReceived,
  getStateForSync,
}: UseGameChannelOptions<TState>) {
  const [partnerInRoom, setPartnerInRoom] = useState(false);
  const [connected, setConnected] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const seqRef = useRef(0);
  const remoteSeqRef = useRef(0);
  const callbacksRef = useRef({ onStateReceived, onEventReceived, getStateForSync });
  callbacksRef.current = { onStateReceived, onEventReceived, getStateForSync };

  const partnerId: PersonaId = persona === 'p1' ? 'p2' : 'p1';

  const broadcastState = useCallback(
    (state: TState) => {
      const channel = channelRef.current;
      if (!channel) return;
      seqRef.current += 1;
      const packet: GamePacket<TState> = {
        type: 'state',
        sender: persona,
        seq: seqRef.current,
        payload: state,
      };
      channel
        .send({
          type: 'broadcast',
          event: 'game_packet',
          payload: packet,
        })
        .catch(() => {});
    },
    [persona]
  );

  const broadcastEvent = useCallback(
    (eventName: string, payload?: unknown) => {
      const channel = channelRef.current;
      if (!channel) return;
      seqRef.current += 1;
      const packet: GamePacket<unknown> = {
        type: 'event',
        sender: persona,
        seq: seqRef.current,
        eventName,
        payload,
      };
      channel
        .send({
          type: 'broadcast',
          event: 'game_packet',
          payload: packet,
        })
        .catch(() => {});
    },
    [persona]
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setConnected(false);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    remoteSeqRef.current = 0;

    const setupChannel = () => {
      if (!active) return;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(() => {});
        channelRef.current = null;
      }

      const channel = supabase.channel(`game:${gameId}`, {
        config: {
          broadcast: { self: false },
          presence: { key: persona },
        },
      });

      const syncPresence = () => {
        const state = channel.presenceState<{ persona?: PersonaId }>();
        let foundPartner = false;
        for (const entries of Object.values(state)) {
          for (const entry of entries) {
            if (entry.persona === partnerId) foundPartner = true;
          }
        }
        setPartnerInRoom(foundPartner);
      };

      channel
        .on('presence', { event: 'sync' }, syncPresence)
        .on('presence', { event: 'join' }, syncPresence)
        .on('presence', { event: 'leave' }, syncPresence)
        .on('broadcast', { event: 'game_packet' }, ({ payload }) => {
          const packet = payload as GamePacket<TState>;
          if (!packet || packet.sender === persona) return;

          if (packet.type === 'request_sync') {
            const current = callbacksRef.current.getStateForSync?.();
            if (current !== undefined) {
              seqRef.current += 1;
              channel
                .send({
                  type: 'broadcast',
                  event: 'game_packet',
                  payload: {
                    type: 'state',
                    sender: persona,
                    seq: seqRef.current,
                    payload: current,
                  } satisfies GamePacket<TState>,
                })
                .catch(() => {});
            }
            return;
          }

          if (packet.type === 'state' && packet.payload !== undefined) {
            if (packet.seq < remoteSeqRef.current) return;
            remoteSeqRef.current = packet.seq;
            callbacksRef.current.onStateReceived(packet.payload, packet.sender, packet.seq);
          }

          if (packet.type === 'event' && packet.eventName) {
            callbacksRef.current.onEventReceived?.(
              packet.eventName,
              packet.payload,
              packet.sender
            );
          }
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setConnected(true);
            channel.track({ persona }).catch(() => {});
            channel
              .send({
                type: 'broadcast',
                event: 'game_packet',
                payload: {
                  type: 'request_sync',
                  sender: persona,
                  seq: 0,
                } satisfies GamePacket<TState>,
              })
              .catch(() => {});
          } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
            setConnected(false);
          }
        });

      channelRef.current = channel;
    };

    setupChannel();

    const recover = () => {
      if (document.visibilityState === 'hidden') return;
      const state = (channelRef.current as unknown as { state?: string } | null)?.state;
      if (!channelRef.current || state === 'closed' || state === 'errored') {
        setupChannel();
      } else {
        channelRef.current.track({ persona }).catch(() => {});
        channelRef.current
          .send({
            type: 'broadcast',
            event: 'game_packet',
            payload: {
              type: 'request_sync',
              sender: persona,
              seq: 0,
            } satisfies GamePacket<TState>,
          })
          .catch(() => {});
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') recover();
    };

    window.addEventListener('focus', recover);
    window.addEventListener('pageshow', recover);
    document.addEventListener('visibilitychange', onVisibility);

    const healthCheck = setInterval(() => {
      const state = (channelRef.current as unknown as { state?: string } | null)?.state;
      if (!channelRef.current || state === 'closed' || state === 'errored') {
        setupChannel();
      }
    }, 4000);

    return () => {
      active = false;
      clearInterval(healthCheck);
      window.removeEventListener('focus', recover);
      window.removeEventListener('pageshow', recover);
      document.removeEventListener('visibilitychange', onVisibility);
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(() => {});
        channelRef.current = null;
      }
    };
  }, [gameId, persona, partnerId]);

  return {
    partnerInRoom,
    connected,
    broadcastState,
    broadcastEvent,
  };
}
