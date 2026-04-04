import { create } from 'zustand';
import { api } from '../services/api';
import type { WeeklyLetter } from '../types';

interface MirrorState {
  letters: WeeklyLetter[];
  isLoading: boolean;
  isGenerating: boolean;
  fetchLetters: () => Promise<void>;
  generate: () => Promise<void>;
}

export const useMirrorStore = create<MirrorState>((set, get) => ({
  letters: [],
  isLoading: false,
  isGenerating: false,

  fetchLetters: async () => {
    set({ isLoading: true });
    try {
      const letters = await api.mirror.getLetters();
      set({ letters });
    } catch (error) {
      console.error('Failed to fetch weekly letters:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  generate: async () => {
    set({ isGenerating: true });
    try {
      const letter = await api.mirror.generate();
      if (letter) {
        const existing = get().letters.filter((l) => l.week_start !== letter.week_start);
        set({ letters: [letter, ...existing] });
      }
    } catch (error) {
      console.error('Failed to generate weekly letter:', error);
    } finally {
      set({ isGenerating: false });
    }
  },
}));
