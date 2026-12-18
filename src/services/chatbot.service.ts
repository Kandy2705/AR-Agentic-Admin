import type { ChatbotStatus } from '@/types/api';
import { http } from './http';

/** The assistant service as seen from the Backend (Admin only). */
export const chatbotService = {
  status: (signal?: AbortSignal) => http.get<ChatbotStatus>('/admin/chatbot/status', signal),
};
