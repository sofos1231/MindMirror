import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { Memory } from '../types';

export type { Memory };

interface MemoryState {
  memories: Memory[];
  isLoading: boolean;
  fetchMemories: () => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
}

export const useMemoryStore = create<MemoryState>((set, get) => ({
  memories: [],
  isLoading: false,

  fetchMemories: async () => {
    set({ isLoading: true });
    try {
      const memories = await api.memories.getAll();
      set({ memories });
    } catch (error: any) {
      console.error('Failed to fetch memories:', error);
      Alert.alert(i18n.t('memories.connectionError'), i18n.t('memories.connectionErrorMessage'));
    } finally {
      set({ isLoading: false });
    }
  },

  deleteMemory: async (id: string) => {
    try {
      // Optimistic removal
      set({ memories: get().memories.filter((m) => m.id !== id) });
      await api.memories.delete(id);
    } catch (error: any) {
      console.error('Failed to delete memory:', error);
      Alert.alert(i18n.t('memories.deleteError'), i18n.t('memories.deleteErrorMessage'));
      // Re-fetch on failure
      get().fetchMemories();
    }
  },
}));
