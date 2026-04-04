import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';

const SHOWN_KEY = 'mm_hard_q_shown'; // stores YYYY-MM-DD of last shown date

interface HardQuestionStore {
  question: string | null;
  screenVisible: boolean;
  pendingQuestion: string | null;  // pre-fills chat input
  isLoading: boolean;

  loadToday: () => Promise<void>;
  answer: () => void;           // "I want to answer this"
  dismiss: () => void;          // "Not today"
  clearPending: () => void;
}

function today(): string {
  return new Date().toISOString().split('T')[0]!;
}

export const useHardQuestionStore = create<HardQuestionStore>((set, get) => ({
  question: null,
  screenVisible: false,
  pendingQuestion: null,
  isLoading: false,

  loadToday: async () => {
    // Only show once per day
    const lastShown = await SecureStore.getItemAsync(SHOWN_KEY).catch(() => null);
    if (lastShown === today()) return;

    set({ isLoading: true });
    try {
      const result = await api.hardQuestion.getToday();
      if (result.question) {
        set({ question: result.question, screenVisible: true });
        await SecureStore.setItemAsync(SHOWN_KEY, today());
      }
    } catch {
      // non-critical — silently skip
    } finally {
      set({ isLoading: false });
    }
  },

  answer: () => {
    const { question } = get();
    set({ screenVisible: false, pendingQuestion: question });
  },

  dismiss: () => {
    set({ screenVisible: false });
  },

  clearPending: () => set({ pendingQuestion: null }),
}));
