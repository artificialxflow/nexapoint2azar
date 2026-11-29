import { NextRequest } from 'next/server';
import { handleAuthRouteError } from '@/src/lib/auth/api';
import { requireBusinessAccess } from '@/src/lib/business/access';
import { subscribeChatBus } from '@/src/lib/meizito/chat/chat-bus';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ businessId: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const { businessId } = await ctx.params;
    await requireBusinessAccess(req, businessId);

    const encoder = new TextEncoder();
    let closed = false;
    let unsubscribe: (() => void) | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        const send = (payload: object) => {
          if (closed) return;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        send({ type: 'connected', businessId, at: new Date().toISOString() });
        unsubscribe = subscribeChatBus(businessId, (ev) => send(ev));
        pingTimer = setInterval(() => {
          send({ type: 'ping', businessId, at: new Date().toISOString() });
        }, 25_000);
      },
      cancel() {
        closed = true;
        if (pingTimer) clearInterval(pingTimer);
        unsubscribe?.();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    return handleAuthRouteError(err, 'meizito.chat-stream');
  }
}