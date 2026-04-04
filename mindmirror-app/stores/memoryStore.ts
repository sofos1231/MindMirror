import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { Memory, MemoryEvidence } from '../types';

export type { Memory };

interface MemoryState {
  memories: Memory[];
  isLoading: boolean;
  evidence: Record<string, MemoryEvidence[]>;
  fetchMemories: () => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  saveFromMessage: (messageId: string | undefined, content: string, type: 'permanent' | 'seasonal', excerpt?: string) => Promise<Memory | null>;
  fetchEvidence: (memoryId: string) => Promise<void>;
  updateMemory: (id: string, patch: Partial<{ content: string; type: string; tags: string[] }>) => Promise<void>;
}

export const useMemoryStore = create<MemoryState>((set, get) => ({
  memories: [],
  isLoading: false,
  evidence: {},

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
      set({ memories: get().memories.filter((m) => m.id !== id) });
      await api.memories.delete(id);
    } catch (error: any) {
      console.error('Failed to delete memory:', error);
      Alert.alert(i18n.t('memories.deleteError'), i18n.t('memories.deleteErrorMessage'));
      get().fetchMemories();
    }
  },

  saveFromMessage: async (messageId, content, type, excerpt) => {
    try {
      const memory = await api.memories.save({ ...(messageId ? { messageId } : {}), content, type, excerpt });
      set({ memories: [memory, ...get().memories] });
      return memory;
    } catch (error: any) {
      console.error('Failed to save memory:', error);
      Alert.alert('Could not save memory', error?.message ?? 'Please try again.');
      return null;
    }
  },

  fetchEvidence: async (memoryId: string) => {
    try {
      const items = await api.memories.getEvidence(memoryId);
      set({ evidence: { ...get().evidence, [memoryId]: items } });
    } catch (error: any) {
      console.error('Failed to fetch evidence:', error);
    }
  },

  updateMemory: async (id, patch) => {
    try {
      const updated = await api.memories.update(id, patch);
      set({
        memories: get().memories.map((m) => (m.id === id ? { ...m, ...updated } : m)),
      });
    } catch (error: any) {
      console.error('Failed to update memory:', error);
    }
  },
}));
