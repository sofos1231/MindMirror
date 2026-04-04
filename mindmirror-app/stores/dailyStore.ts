import { create } from 'zustand';
import { api } from '../services/api';
import type { DailySentence } from '../types';

interface DailyState {
  todaySentence: DailySentence | null;
  isLoading: boolean;
  isGenerating: boolean;
  fetchToday: () => Promise<void>;
  generate: (style?: 'plain' | 'poetic' | 'cinematic') => Promise<void>;
}

export const useDailyStore = create<DailyState>((set) => ({
  todaySentence: null,
  isLoading: false,
  isGenerating: false,

  fetchToday: async () => {
    set({ isLoading: true });
    try {
      const today = new Date().toISOString().split('T')[0]!;
      const sentence = await api.daily.getForDate(today);
      set({ todaySentence: sentence });
    } catch (error) {
      console.error('Failed to fetch daily sentence:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  generate: async (style = 'plain') => {
    set({ isGenerating: true });
    try {
      const today = new Date().toISOString().split('T')[0]!;
      const sentence = await api.daily.generate({ date: today, style });
      set({ todaySentence: sentence });
    } catch (error) {
      console.error('Failed to generate daily sentence:', error);
    } finally {
      set({ isGenerating: false });
    }
  },
}));
