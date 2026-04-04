import { create } from 'zustand';
import type { Person } from '../types';

interface WorldState {
  people: Person[];
  insights: string[];
  loading: boolean;
  insightsLoading: boolean;
  setPeople: (people: Person[]) => void;
  setInsights: (insights: string[]) => void;
  setLoading: (v: boolean) => void;
  setInsightsLoading: (v: boolean) => void;
  updatePersonNotes: (id: string, notes: string) => void;
  removePerson: (id: string) => void;
}

export const useWorldStore = create<WorldState>((set) => ({
  people: [],
  insights: [],
  loading: false,
  insightsLoading: false,
  setPeople: (people) => set({ people }),
  setInsights: (insights) => set({ insights }),
  setLoading: (loading) => set({ loading }),
  setInsightsLoading: (insightsLoading) => set({ insightsLoading }),
  updatePersonNotes: (id, notes) =>
    set((s) => ({ people: s.people.map((p) => p.id === id ? { ...p, user_notes: notes } : p) })),
  removePerson: (id) =>
    set((s) => ({ people: s.people.filter((p) => p.id !== id) })),
}));
