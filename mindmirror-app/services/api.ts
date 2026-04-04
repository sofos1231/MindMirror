import { Platform } from 'react-native';
import i18n from '../i18n';
import { API_URL } from '../constants/config';
import { useAuthStore } from '../stores/authStore';
import { useLanguageStore } from '../stores/languageStore';
import { supabase } from './supabase';
import type {
  Message,
  Memory,
  MemoryEvidence,
  JournalEntry,
  ImageMessage,
  ReturnHook,
  DailySentence,
  Insight,
  WeeklyLetter,
  UserProfile,
  Person,
  ShadowTopic,
  SharedConnection,
  SharedObservation,
  DailyObservation,
  Portrait,
  Chapter,
  AuditEvent,
  Conversation,
  Place,
  PlaceContext,
} from '../types';

/** Returns a fresh access token, refreshing proactively if it expires in <60s. */
async function getValidToken(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return useAuthStore.getState().token;

    const expiresAt = (session.expires_at ?? 0) * 1000;
    const now = Date.now();

    if (expiresAt - now < 60_000) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed.session) return refreshed.session.access_token;
    }

    return session.access_token;
  } catch {
    return useAuthStore.getState().token;
  }
}

async function doFetch(path: string, token: string | null, options?: RequestInit): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  try {
    return await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { ...headers, ...options?.headers },
    });
  } catch {
    throw new Error(i18n.t('errors.networkError'));
  }
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = await getValidToken();
  let res = await doFetch(path, token, options);

  // On 401: try one silent refresh then retry
  if (res.status === 401) {
    try {
      const { data } = await supabase.auth.refreshSession();
      if (data.session) {
        res = await doFetch(path, data.session.access_token, options);
      }
    } catch { /* ignore, will hit the 401 check below */ }

    if (res.status === 401) {
      useAuthStore.getState().setSessionDead(true);
      throw new Error('Session expired');
    }
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(body || `API error: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  chat: {
    getMessages: (options?: { limit?: number; today?: boolean }) => {
      const params = new URLSearchParams();
      if (options?.limit) params.set('limit', String(options.limit));
      if (options?.today) params.set('today', 'true');
      const qs = params.toString();
      return request<Message[]>(qs ? `/chat/messages?${qs}` : '/chat/messages');
    },

    sendMessage: (content: string, imageBase64?: string, imageMimeType?: string) => {
      const language = useLanguageStore.getState().language;
      return request<Message & { candidate?: { candidate: string; confidence: number } }>('/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          content,
          language,
          ...(imageBase64 ? { imageBase64, imageMimeType } : {}),
        }),
      });
    },

    /**
     * Streaming send via SSE.
     * - Web: uses fetch + ReadableStream (browser native)
     * - Native: uses XHR onprogress (React Native fetch lacks ReadableStream body)
     */
    streamMessage: async (
      content: string,
      imageBase64: string | undefined,
      imageMimeType: string | undefined,
      onToken: (token: string) => void,
      onDone: (messageId: string, candidate?: { candidate: string; confidence: number }) => void,
      onError: (message: string) => void,
    ): Promise<void> => {
      const token = await getValidToken();
      const language = useLanguageStore.getState().language;
      const body = JSON.stringify({
        content,
        language,
        ...(imageBase64 ? { imageBase64, imageMimeType } : {}),
      });
      const url = `${API_URL}/chat/stream`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      // ── Shared SSE line parser ───────────────────────────────────────────
      function processLines(lines: string[]) {
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          try {
            const event = JSON.parse(json);
            if (event.type === 'token') onToken(event.token);
            else if (event.type === 'done') onDone(event.messageId, event.candidate);
            else if (event.type === 'error') onError(event.message);
          } catch { /* malformed line — skip */ }
        }
      }

      // ── Native path: XHR onprogress ─────────────────────────────────────
      if (Platform.OS !== 'web') {
        return new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', url);
          Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));

          let processedLength = 0;
          let buffer = '';

          xhr.onprogress = () => {
            const newData = xhr.responseText.slice(processedLength);
            processedLength = xhr.responseText.length;
            buffer += newData;
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            processLines(lines);
          };

          xhr.onload = () => {
            if (xhr.status === 401) {
              supabase.auth.refreshSession().then(({ data }) => {
                if (data.session) {
                  api.chat.streamMessage(content, imageBase64, imageMimeType, onToken, onDone, onError)
                    .then(resolve).catch(reject);
                } else {
                  useAuthStore.getState().setSessionDead(true);
                  reject(new Error('Session expired'));
                }
              }).catch(() => reject(new Error('Session expired')));
              return;
            }
            if (xhr.status < 200 || xhr.status >= 300) {
              reject(new Error(`API error: ${xhr.status}`));
              return;
            }
            // Process any remaining buffered data
            if (buffer.trim()) {
              const lines = buffer.split('\n');
              buffer = '';
              processLines(lines);
            }
            resolve();
          };

          xhr.onerror = () => reject(new Error(i18n.t('errors.networkError')));
          xhr.send(body);
        });
      }

      // ── Web path: fetch + ReadableStream ────────────────────────────────
      let res: Response;
      try {
        res = await fetch(url, { method: 'POST', headers, body });
      } catch {
        throw new Error(i18n.t('errors.networkError'));
      }

      if (res.status === 401) {
        try {
          const { data } = await supabase.auth.refreshSession();
          if (data.session) {
            return api.chat.streamMessage(content, imageBase64, imageMimeType, onToken, onDone, onError);
          }
        } catch {}
        useAuthStore.getState().setSessionDead(true);
        throw new Error('Session expired');
      }

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(errBody || `API error: ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) { onError('Streaming not supported'); return; }

      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        processLines(lines);
      }
    },

    endSession: () =>
      request<Conversation | null>('/chat/end-session', { method: 'POST', body: '{}' }),

    getImages: (month?: string) =>
      request<ImageMessage[]>(month ? `/chat/images?month=${month}` : '/chat/images'),
  },

  memories: {
    getAll: () => request<Memory[]>('/memories'),
    delete: (id: string) => request<void>(`/memories/${id}`, { method: 'DELETE' }),
    save: (body: { messageId?: string; content: string; type?: 'permanent' | 'seasonal'; excerpt?: string }) =>
      request<Memory>('/memories/save', { method: 'POST', body: JSON.stringify(body) }),
    getEvidence: (id: string) => request<MemoryEvidence[]>(`/memories/${id}/evidence`),
    update: (id: string, patch: Partial<{ content: string; type: string; tags: string[] }>) =>
      request<Memory>(`/memories/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  },

  profile: {
    get: () => request<UserProfile>('/profile'),
    updatePreferences: (patch: { tone?: string; preferences?: Record<string, any> }) =>
      request<UserProfile>('/profile/preferences', { method: 'PATCH', body: JSON.stringify(patch) }),
    seed: (data: { name: string; seed_1: string; seed_2: string; seed_3: string }) =>
      request<{ success: boolean }>('/profile/seed', { method: 'POST', body: JSON.stringify(data) }),
  },

  privacy: {
    forgetRange: (days: number) =>
      request<{ success: boolean }>('/privacy/forget-range', {
        method: 'POST',
        body: JSON.stringify({ days }),
      }),
    export: () => request<Record<string, any[]>>('/privacy/export'),
    deleteAll: () => request<{ success: boolean }>('/privacy/delete-all', { method: 'DELETE' }),
  },

  hooks: {
    generate: () => request<ReturnHook | null>('/hooks/generate', { method: 'POST', body: '{}' }),
    getLatest: () => request<ReturnHook | null>('/hooks/latest'),
    dismiss: (id: string) => request<{ success: boolean }>(`/hooks/${id}`, { method: 'DELETE' }),
  },

  daily: {
    generate: (body?: { date?: string; style?: 'plain' | 'poetic' | 'cinematic' }) =>
      request<DailySentence | null>('/daily/generate', {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      }),
    getForDate: (date: string) => request<DailySentence | null>(`/daily?date=${date}`),
  },

  insights: {
    generate: () => request<Insight[]>('/insights/generate', { method: 'POST', body: '{}' }),
    getAll: () => request<Insight[]>('/insights'),
  },

  mirror: {
    generate: () => request<WeeklyLetter | null>('/mirror/generate', { method: 'POST', body: '{}' }),
    getLetters: () => request<WeeklyLetter[]>('/mirror'),
  },

  proactive: {
    getSmartQuestion: () => request<{ question: string }>('/proactive/smart-question'),
  },

  // Phase 8 — Shared Anima (architecture stub — UI in v2)
  shared: {
    createInvite: () =>
      request<{ code: string; connectionId: string | null }>('/shared/invite', {
        method: 'POST',
        body: '{}',
      }),
    join: (code: string) =>
      request<SharedConnection>('/shared/join', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    getConnection: () =>
      request<SharedConnection | null>('/shared/connection'),
    disconnect: () =>
      request<{ success: boolean }>('/shared/connection', { method: 'DELETE' }),
    setMemoryVisibility: (memoryId: string, visibility: 'private' | 'shared') =>
      request<Memory>(`/shared/memories/${memoryId}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ visibility }),
      }),
    setInsightVisibility: (insightId: string, visibility: 'private' | 'shared') =>
      request<Insight>(`/shared/insights/${insightId}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ visibility }),
      }),
    getObservations: () =>
      request<SharedObservation[]>('/shared/observations'),
  },

  hardQuestion: {
    getToday: () =>
      request<{ question: string; date: string; fresh: boolean }>('/hard-question/today'),
  },

  capsule: {
    generate: (body: { deliveryDate: string; dnaSections?: Record<string, string> }) =>
      request<{ id: string; letter: string; deliveryDate: string; generatedAt: string }>(
        '/capsule/generate',
        { method: 'POST', body: JSON.stringify(body) }
      ),
    getAll: () =>
      request<Array<{ id: string; delivery_date: string; created_at: string }>>('/capsule'),
  },

  shadow: {
    getAll: () => request<ShadowTopic[]>('/shadow'),
    getOne: (id: string) => request<ShadowTopic>(`/shadow/${id}`),
    resolve: (id: string) => request<{ success: boolean }>(`/shadow/${id}/resolve`, { method: 'PATCH', body: '{}' }),
  },

  dna: {
    generate: () =>
      request<{ sections: { mostThemselves: string; fearAvoidance: string; recurringTheme: string; wantsMostAsksLeast: string; whoTheyAre: string }; generatedAt: string }>(
        '/dna/generate',
        { method: 'POST', body: '{}' }
      ),
  },

  people: {
    getAll: () => request<Person[]>('/people'),
    getInsights: () => request<string[]>('/people/insights'),
    getPersonInsights: (id: string) => request<string[]>(`/people/${id}/insights`),
    updateNotes: (id: string, user_notes: string) =>
      request<Person>(`/people/${id}`, { method: 'PATCH', body: JSON.stringify({ user_notes }) }),
    delete: (id: string) => request<void>(`/people/${id}`, { method: 'DELETE' }),
  },

  voice: {
    transcribe: (body: { audioBase64: string; mimeType?: string }) =>
      request<{ transcript: string }>('/voice/transcribe', {
        method: 'POST',
        body: JSON.stringify(body),
      }),

    session: (body: { audioBase64: string; mimeType?: string; language?: string }) =>
      request<{
        transcript: string;
        id: string;
        role: string;
        content: string;
        user_id: string;
        created_at: string;
        candidate?: { candidate: string; confidence: number };
      }>('/voice/session', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },

  observation: {
    getToday: () => request<DailyObservation | null>('/observation/today'),
    generate: () => request<DailyObservation | null>('/observation/generate', { method: 'POST', body: '{}' }),
  },

  portrait: {
    getLatest: () => request<Portrait | null>('/portrait/latest'),
    generate: () => request<Portrait | null>('/portrait/generate', { method: 'POST', body: '{}' }),
  },

  chapters: {
    getAll: () => request<Chapter[]>('/chapters'),
    generate: () => request<Chapter[]>('/chapters/generate', { method: 'POST', body: '{}' }),
  },

  audit: {
    getHistory: () => request<AuditEvent[]>('/audit'),
  },

  conversations: {
    getAll: () => request<Conversation[]>('/conversations'),
  },

  places: {
    getAll: () => request<Place[]>('/places'),
    getContext: (id: string) => request<PlaceContext>(`/places/${id}/context`),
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
