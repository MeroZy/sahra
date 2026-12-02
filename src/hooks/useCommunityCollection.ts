'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase';

interface UseCommunityCollectionOptions {
  orderBy?: string;
  ascending?: boolean;
}

export function useCommunityCollection<T extends { id: string }>(
  table: string,
  options: UseCommunityCollectionOptions = {}
) {
  const { orderBy = 'created_at', ascending = false } = options;
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);

  const fetchItems = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setConfigured(false);
      setLoading(false);
      return;
    }

    setConfigured(true);
    const { data, error: fetchError } = await supabase
      .from(table)
      .select('*')
      .order(orderBy, { ascending });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setError(null);
      setItems((data as T[]) || []);
    }
    setLoading(false);
  }, [table, orderBy, ascending]);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setConfigured(false);
      setLoading(false);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    void fetchItems();

    const setupChannel = () => {
      if (!active) return;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(() => {});
        channelRef.current = null;
      }

      const channel = supabase
        .channel(`collection:${table}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table },
          () => {
            void fetchItems();
          }
        )
        .subscribe();

      channelRef.current = channel;
    };

    setupChannel();

    const recover = () => {
      if (document.visibilityState === 'hidden') return;
      void fetchItems();
      const state = (channelRef.current as unknown as { state?: string } | null)?.state;
      if (!channelRef.current || state === 'closed' || state === 'errored') {
        setupChannel();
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
  }, [table, fetchItems]);

  const insertItem = useCallback(
    async (payload: Omit<T, 'id'> | Partial<T>) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: 'Supabase غير مربوط لسه' };
      const { data, error: insertError } = await supabase
        .from(table)
        .insert(payload as Record<string, unknown>)
        .select()
        .single();
      if (insertError) return { error: insertError.message };
      if (data) {
        setItems((prev) => {
          const exists = prev.some((row) => row.id === (data as T).id);
          return exists ? prev : [data as T, ...prev];
        });
      }
      return { data: data as T, error: null };
    },
    [table]
  );

  const updateItem = useCallback(
    async (id: string, patch: Partial<T>) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: 'Supabase غير مربوط لسه' };
      setItems((prev) =>
        prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
      );
      const { error: updateError } = await supabase
        .from(table)
        .update(patch as Record<string, unknown>)
        .eq('id', id);
      if (updateError) {
        void fetchItems();
        return { error: updateError.message };
      }
      return { error: null };
    },
    [table, fetchItems]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: 'Supabase غير مربوط لسه' };
      setItems((prev) => prev.filter((row) => row.id !== id));
      const { error: deleteError } = await supabase
        .from(table)
        .delete()
        .eq('id', id);
      if (deleteError) {
        void fetchItems();
        return { error: deleteError.message };
      }
      return { error: null };
    },
    [table, fetchItems]
  );

  return {
    items,
    loading,
    error,
    configured,
    refresh: fetchItems,
    insertItem,
    updateItem,
    deleteItem,
  };
}
