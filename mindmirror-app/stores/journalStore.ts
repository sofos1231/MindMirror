import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { JournalEntry } from '../types';

export type { JournalEntry };

interface JournalState {
  entries: JournalEntry[];
  selectedDate: string | null;
  selectedEntry: JournalEntry | null;
  isLoading: boolean;
  isGenerating: boolean;
  fetchEntries: (month?: string) => Promise<void>;
  selectDate: (date: string) => void;
  generateEntry: (date?: string) => Promise<void>;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  selectedDate: null,
  selectedEntry: null,
  isLoading: false,
  isGenerating: false,

  fetchEntries: async (month?: string) => {
    set({ isLoading: true });
    try {
      const entries = await api.journal.getEntries(month);
      set({ entries });
    } catch (error: any) {
      console.error('Failed to fetch journal entries:', error);
      Alert.alert(i18n.t('journal.connectionError'), i18n.t('journal.connectionErrorMessage'));
    } finally {
      set({ isLoading: false });
    }
  },

  selectDate: (date: string) => {
    const entry = get().entries.find((e) => e.date === date) ?? null;
    set({ selectedDate: date, selectedEntry: entry });
  },

  generateEntry: async (date?: string) => {
    set({ isGenerating: true });
    try {
      const entry = await api.journal.generate(date);
      set((state) => {
        const exists = state.entries.findIndex((e) => e.date === entry.date);
        const entries =
          exists >= 0
            ? state.entries.map((e, i) => (i === exists ? entry : e))
            : [...state.entries, entry];
        return {
          entries,
          selectedEntry: state.selectedDate === entry.date ? entry : state.selectedEntry,
        };
      });
    } catch (error: any) {
      console.error('Failed to generate journal entry:', error);
      const message = error?.message?.includes('No messages found')
        ? i18n.t('journal.noMessagesError')
        : i18n.t('journal.generationError');
      Alert.alert(i18n.t('journal.generationFailed'), message);
    } finally {
      set({ isGenerating: false });
    }
  },
}));
