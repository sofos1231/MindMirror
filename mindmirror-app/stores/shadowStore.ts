import { create } from 'zustand';
import { api } from '../services/api';
import type { ShadowTopic } from '../types';

interface ShadowStore {
  topics: ShadowTopic[];
  isLoading: boolean;
  selectedTopic: ShadowTopic | null;
  timelineVisible: boolean;
  fetchTopics: () => Promise<void>;
  resolve: (id: string) => Promise<void>;
  openTimeline: (topic: ShadowTopic) => void;
  closeTimeline: () => void;
}

export const useShadowStore = create<ShadowStore>((set, get) => ({
  topics: [],
  isLoading: false,
  selectedTopic: null,
  timelineVisible: false,

  fetchTopics: async () => {
    set({ isLoading: true });
    try {
      const topics = await api.shadow.getAll();
      set({ topics });
    } catch {
      // silently ignore — shadow is non-critical
    } finally {
      set({ isLoading: false });
    }
  },

  resolve: async (id: string) => {
    await api.shadow.resolve(id);
    set((s) => ({
      topics: s.topics.filter((t) => t.id !== id),
      timelineVisible: false,
      selectedTopic: null,
    }));
  },

  openTimeline: (topic) => set({ selectedTopic: topic, timelineVisible: true }),
  closeTimeline: () => set({ timelineVisible: false, selectedTopic: null }),
}));
