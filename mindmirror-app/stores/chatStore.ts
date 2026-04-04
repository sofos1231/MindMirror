import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { Message, MemoryCandidate } from '../types';

export type { Message };

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  memoryCandidates: Record<string, MemoryCandidate>;
  prefillFromObservation: string | null;
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string, imageBase64?: string, imageMimeType?: string, localImageUri?: string) => Promise<void>;
  endSession: () => Promise<void>;
  dismissCandidate: (messageId: string) => void;
  setPrefillFromObservation: (text: string | null) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  isSending: false,
  memoryCandidates: {},
  prefillFromObservation: null,
  setPrefillFromObservation: (text) => set({ prefillFromObservation: text }),

  fetchMessages: async () => {
    set({ isLoading: true });
    try {
      const messages = await api.chat.getMessages({ today: true });
      set({ messages });
    } catch (error: any) {
      console.error('Failed to fetch messages:', error);
      Alert.alert(i18n.t('chat.connectionError'), i18n.t('chat.connectionErrorMessage'));
    } finally {
      set({ isLoading: false });
    }
  },

  sendMessage: async (content, imageBase64, imageMimeType, localImageUri) => {
    const tempUserId = `temp-user-${Date.now()}`;
    const tempAiId  = `temp-ai-${Date.now()}`;

    const userMessage: Message = {
      id: tempUserId,
      user_id: '',
      role: 'user',
      content,
      image_url: localImageUri,
      created_at: new Date().toISOString(),
    };

    // Streaming placeholder — shows immediately with empty content
    const streamingMessage: Message = {
      id: tempAiId,
      user_id: '',
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
      isStreaming: true,
    };

    set((state) => ({
      messages: [...state.messages, userMessage, streamingMessage],
      isSending: true,
    }));

    // ── Token batching ─────────────────────────────────────────────────────
    // Accumulate tokens and flush every 30ms to avoid per-token re-renders.
    let tokenBuffer = '';
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flushTokens = () => {
      if (!tokenBuffer) return;
      const accumulated = tokenBuffer;
      tokenBuffer = '';
      flushTimer = null;
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === tempAiId ? { ...m, content: m.content + accumulated } : m,
        ),
      }));
    };

    const onToken = (token: string) => {
      tokenBuffer += token;
      if (!flushTimer) {
        flushTimer = setTimeout(flushTokens, 30);
      }
    };

    const onDone = (messageId: string, candidate?: { candidate: string; confidence: number }) => {
      // Flush any remaining buffered tokens first
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
      flushTokens();

      set((state) => {
        const newCandidates = { ...state.memoryCandidates };
        if (candidate?.candidate) {
          newCandidates[messageId] = {
            messageId,
            candidate: candidate.candidate,
            confidence: candidate.confidence,
          };
        }
        return {
          messages: state.messages.map((m) =>
            m.id === tempAiId
              ? { ...m, id: messageId, isStreaming: false } // false = was streamed, now complete
              : m,
          ),
          memoryCandidates: newCandidates,
          isSending: false,
        };
      });
    };

    const onError = (message: string) => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== tempAiId && m.id !== tempUserId),
        isSending: false,
      }));
      Alert.alert(
        i18n.t('chat.messageFailed'),
        message,
        [
          { text: i18n.t('chat.cancel'), style: 'cancel' },
          { text: i18n.t('chat.retry'), onPress: () => get().sendMessage(content, imageBase64, imageMimeType, localImageUri) },
        ],
      );
    };

    try {
      await api.chat.streamMessage(content, imageBase64, imageMimeType, onToken, onDone, onError);
    } catch (err: any) {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== tempAiId && m.id !== tempUserId),
        isSending: false,
      }));
      Alert.alert(
        i18n.t('chat.messageFailed'),
        err?.message ?? i18n.t('chat.messageFailedMessage'),
        [
          { text: i18n.t('chat.cancel'), style: 'cancel' },
          { text: i18n.t('chat.retry'), onPress: () => get().sendMessage(content, imageBase64, imageMimeType, localImageUri) },
        ],
      );
    }
  },

  endSession: async () => {
    const { messages } = get();
    if (messages.length < 2) return;
    try {
      await api.chat.endSession();
    } catch (error: any) {
      console.error('Failed to end session:', error);
    }
  },

  dismissCandidate: (messageId: string) => {
    set((state) => {
      const next = { ...state.memoryCandidates };
      delete next[messageId];
      return { memoryCandidates: next };
    });
  },
}));
