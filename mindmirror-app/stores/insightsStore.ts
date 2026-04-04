import { create } from 'zustand';
import { api } from '../services/api';
import type { Insight } from '../types';

interface InsightsState {
  insights: Insight[];
  isLoading: boolean;
  isGenerating: boolean;
  fetchInsights: () => Promise<void>;
  generate: () => Promise<void>;
}

export const useInsightsStore = create<InsightsState>((set, get) => ({
  insights: [],
  isLoading: false,
  isGenerating: false,

  fetchInsights: async () => {
    set({ isLoading: true });
    try {
      const insights = await api.insights.getAll();
      set({ insights });
    } catch (error) {
      console.error('Failed to fetch insights:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  generate: async () => {
    set({ isGenerating: true });
    try {
      const newInsights = await api.insights.generate();
      set({ insights: [...newInsights, ...get().insights] });
    } catch (error) {
      console.error('Failed to generate insights:', error);
    } finally {
      set({ isGenerating: false });
    }
  },
}));
