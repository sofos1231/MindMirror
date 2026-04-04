import { create } from 'zustand';
import { api } from '../services/api';
import type { ReturnHook } from '../types';

interface HooksState {
  latestHook: ReturnHook | null;
  isLoading: boolean;
  fetchLatest: () => Promise<void>;
  generate: () => Promise<void>;
  dismiss: (id: string) => Promise<void>;
}

export const useHooksStore = create<HooksState>((set) => ({
  latestHook: null,
  isLoading: false,

  fetchLatest: async () => {
    set({ isLoading: true });
    try {
      const hook = await api.hooks.getLatest();
      set({ latestHook: hook });
    } catch (error) {
      console.error('Failed to fetch return hook:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  generate: async () => {
    try {
      const hook = await api.hooks.generate();
      set({ latestHook: hook });
    } catch (error) {
      console.error('Failed to generate return hook:', error);
    }
  },

  dismiss: async (id: string) => {
    set({ latestHook: null });
    try {
      await api.hooks.dismiss(id);
    } catch (error) {
      console.error('Failed to dismiss hook:', error);
    }
  },
}));
