import type { AttachmentRef } from '@/src/types/attachment';

/** MeizitoAttachment (`{ fileRef }`) یا AttachmentRef تخت را به لیست ref تبدیل می‌کند. */
export function extractAttachmentRefsFromPayload(refs: unknown): AttachmentRef[] {
  if (!Array.isArray(refs)) return [];
  const out: AttachmentRef[] = [];
  for (const item of refs) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    if (typeof row.fileKey === 'string' && row.fileKey.trim()) {
      out.push(item as AttachmentRef);
      continue;
    }
    const nested = row.fileRef;
    if (nested && typeof nested === 'object') {
      const fr = nested as AttachmentRef;
      if (fr.fileKey?.trim()) out.push(fr);
    }
  }
  return out;
}