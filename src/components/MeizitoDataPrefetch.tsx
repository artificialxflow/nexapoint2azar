'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useBusinessOptional } from '@/src/context/BusinessContext';
import { FRONTEND_ONLY } from '@/src/lib/frontend-config';
import { fetchWorkspaceSnapshot } from '@/src/lib/meizito/workspace/client';
import { meizitoWorkspaceQueryKey } from '@/src/lib/meizito/workspace/useWorkspaceQuery';
import { meizitoFetch } from '@/src/lib/meizito/client';
import { emitInAppNotification } from '@/src/lib/in-app-notifications';
import type { MeizitoChatMessage } from '@/src/types/meizito';
import { NEXA_CHAT_SSE_EVENT } from '@/src/lib/meizito/chat/sse-events';

/** Prefetch workspace + team-directory when business is known (v10 perf). */
const WORKSPACE_PREFETCH_VIEWS = new Set([
  'tasks',
  'work-requests',
  'hr',
  'dashboard',
]);

export default function MeizitoDataPrefetch() {
  const business = useBusinessOptional();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const businessId = business?.activeBusinessId ?? null;
  const selfNameRef = useRef('');

  useEffect(() => {
    if (FRONTEND_ONLY || !businessId) return;
    void fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { user?: { displayName?: string | null; mobilePhone?: string } } } | null) => {
        const u = json?.data?.user;
        selfNameRef.current = u?.displayName?.trim() || u?.mobilePhone?.trim() || '';
      })
      .catch(() => {});
  }, [businessId]);

  useEffect(() => {
    if (FRONTEND_ONLY || !businessId) return;

    let es: EventSource | null = null;
    let pollTimer: number | null = null;
    let knownMessageIds = new Set<string>();
    let seeded = false;

    const notifyIfForeign = (m: MeizitoChatMessage) => {
      if (knownMessageIds.has(m.id)) return;
      knownMessageIds.add(m.id);
      const self = selfNameRef.current;
      if (self && m.author === self) return;
      emitInAppNotification({
        title: 'پیام جدید در گفتگو',
        body: `${m.author}: ${m.body.slice(0, 120)}`,
        href: '/dashboard/chats',
      });
    };

    const onSsePayload = (data: { type?: string; message?: MeizitoChatMessage }) => {
      if (data.type === 'message.created' && data.message) {
        notifyIfForeign(data.message);
        window.dispatchEvent(new CustomEvent(NEXA_CHAT_SSE_EVENT, { detail: data.message }));
      }
    };

    const startPolling = () => {
      if (pollTimer) return;
      const poll = async () => {
        try {
          const snap = await meizitoFetch<{ messages: MeizitoChatMessage[] }>(businessId, '/chat');
          if (!seeded) {
            knownMessageIds = new Set(snap.messages.map((m) => m.id));
            seeded = true;
            return;
          }
          for (const m of snap.messages) notifyIfForeign(m);
          knownMessageIds = new Set(snap.messages.map((m) => m.id));
        } catch {
          /* ignore */
        }
      };
      pollTimer = window.setInterval(() => void poll(), 90_000);
      void poll();
    };

    const connectSse = () => {
      es = new EventSource(
        `/api/meizito/${encodeURIComponent(businessId)}/chat-stream`,
        { withCredentials: true }
      );
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type?: string; message?: MeizitoChatMessage };
          onSsePayload(data);
        } catch {
          /* ignore */
        }
      };
      es.onerror = () => {
        es?.close();
        es = null;
        startPolling();
        window.setTimeout(connectSse, 5_000);
      };
    };

    connectSse();
    startPolling();

    return () => {
      es?.close();
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [businessId]);

  useEffect(() => {
    if (FRONTEND_ONLY || !businessId) return;
    const view = pathname?.match(/\/dashboard\/([^/?]+)/)?.[1] ?? '';
    const prefetchWorkspace = view === '' || WORKSPACE_PREFETCH_VIEWS.has(view);
    const skipWorkspaceSnapshot = view === 'chats';
    if (prefetchWorkspace && !skipWorkspaceSnapshot) {
      void queryClient.prefetchQuery({
        queryKey: meizitoWorkspaceQueryKey(businessId),
        queryFn: () => fetchWorkspaceSnapshot(businessId),
      });
    }
    void meizitoFetch(businessId, '/team-directory').catch(() => {});
  }, [businessId, pathname, queryClient]);

  return null;
}