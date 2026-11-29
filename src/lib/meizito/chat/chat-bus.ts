import type { MeizitoChatMessage } from '@/src/types/meizito';

export type ChatBusEvent =
  | { type: 'message.created'; businessId: string; message: MeizitoChatMessage }
  | { type: 'ping'; businessId: string; at: string };

type Listener = (ev: ChatBusEvent) => void;

const listenersByBusiness = new Map<string, Set<Listener>>();

export function subscribeChatBus(businessId: string, listener: Listener): () => void {
  let set = listenersByBusiness.get(businessId);
  if (!set) {
    set = new Set();
    listenersByBusiness.set(businessId, set);
  }
  set.add(listener);
  return () => {
    set!.delete(listener);
    if (set!.size === 0) listenersByBusiness.delete(businessId);
  };
}

export function publishChatMessageCreated(businessId: string, message: MeizitoChatMessage) {
  const set = listenersByBusiness.get(businessId);
  if (!set?.size) return;
  const ev: ChatBusEvent = { type: 'message.created', businessId, message };
  for (const fn of set) {
    try {
      fn(ev);
    } catch {
      /* ignore listener errors */
    }
  }
}