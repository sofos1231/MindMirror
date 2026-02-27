import { Alert } from 'react-native';
import i18n from '../i18n';
import { API_URL } from '../constants/config';
import { useAuthStore } from '../stores/authStore';
import { useLanguageStore } from '../stores/languageStore';
import type { Message, Memory, JournalEntry } from '../types';

function getHeaders(): Record<string, string> {
  const token = useAuthStore.getState().token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  let res: Response;

  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...getHeaders(),
        ...options?.headers,
      },
    });
  } catch (error) {
    throw new Error(i18n.t('errors.networkError'));
  }

  if (res.status === 401) {
    // Token expired — sign out and redirect to login
    useAuthStore.getState().signOut();
    Alert.alert(i18n.t('errors.sessionExpired'), i18n.t('errors.sessionExpiredMessage'));
    throw new Error('Session expired');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(body || `API error: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : undefined;
}

export const api = {
  chat: {
    getMessages: () => request<Message[]>('/chat/messages'),

    sendMessage: (content: string) => {
      const language = useLanguageStore.getState().language;
      return request<Message>('/chat/send', {
        method: 'POST',
        body: JSON.stringify({ content, language }),
      });
    },
  },

  memories: {
    getAll: () => request<Memory[]>('/memories'),
    delete: (id: string) => request<void>(`/memories/${id}`, { method: 'DELETE' }),
  },

  journal: {
    getEntries: (month?: string) =>
      request<JournalEntry[]>(
        month ? `/journal?month=${month}` : '/journal'
      ),

    getEntry: (date: string) =>
      request<JournalEntry>(`/journal/${date}`),

    generate: (date?: string) => {
      const language = useLanguageStore.getState().language;
      return request<JournalEntry>('/journal/generate', {
        method: 'POST',
        body: JSON.stringify({ ...(date ? { date } : {}), language }),
      });
    },
  },
};
