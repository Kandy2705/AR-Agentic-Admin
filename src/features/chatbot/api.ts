import { useQuery } from '@tanstack/react-query';
import { chatbotService } from '@/services/chatbot.service';
import { queryKeys } from '@/services/query-keys';

/** Refreshed every 30 s while the page is open: the Groq quota moves with every question. */
export const CHATBOT_REFRESH_MS = 30_000;

export function useChatbotStatus() {
  return useQuery({
    queryKey: queryKeys.chatbot.status,
    queryFn: ({ signal }) => chatbotService.status(signal),
    refetchInterval: CHATBOT_REFRESH_MS,
  });
}

/** `"987"` / `987` → `987`; anything else → `null`. */
export const asNumber = (value: number | string | null | undefined) => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** `1432` ms → `1.4` (seconds, one decimal). */
export const seconds = (ms: number | null | undefined) =>
  ms == null ? null : Math.round(ms / 100) / 10;
