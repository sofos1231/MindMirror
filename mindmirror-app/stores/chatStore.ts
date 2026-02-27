import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { Message } from '../types';

export type { Message };

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  isSending: false,

  fetchMessages: async () => {
    set({ isLoading: true });
    try {
      const messages = await api.chat.getMessages();
      set({ messages });
    } catch (error: any) {
      console.error('Failed to fetch messages:', error);
      Alert.alert(i18n.t('chat.connectionError'), i18n.t('chat.connectionErrorMessage'));
    } finally {
      set({ isLoading: false });
    }
  },

  sendMessage: async (content: string) => {
    const tempId = `temp-${Date.now()}`;
    const userMessage: Message = {
      id: tempId,
      user_id: '',
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    };

    // Optimistically add user message
    set((state) => ({
      messages: [...state.messages, userMessage],
      isSending: true,
    }));

    try {
      // Backend returns the assistant message
      const assistantMessage = await api.chat.sendMessage(content);

      set((state) => ({
        messages: [...state.messages, assistantMessage],
      }));
    } catch (error: any) {
      console.error('Failed to send message:', error);
      // Remove optimistic message on failure
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== tempId),
      }));
      Alert.alert(
        i18n.t('chat.messageFailed'),
        i18n.t('chat.messageFailedMessage'),
        [
          { text: i18n.t('chat.cancel'), style: 'cancel' },
          { text: i18n.t('chat.retry'), onPress: () => get().sendMessage(content) },
        ]
      );
    } finally {
      set({ isSending: false });
    }
  },
}));
