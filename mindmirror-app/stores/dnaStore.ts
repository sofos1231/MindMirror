import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api } from '../services/api';

const DNA_STORAGE_KEY = 'mm_dna_report';
const FIRST_USE_KEY = 'mm_first_use_date';
const DAYS_REQUIRED = 30;

export interface DNASections {
  mostThemselves: string;
  fearAvoidance: string;
  recurringTheme: string;
  wantsMostAsksLeast: string;
  whoTheyAre: string;
}

export interface DNAReport {
  sections: DNASections;
  generatedAt: string;
}

interface DNAStore {
  report: DNAReport | null;
  isGenerating: boolean;
  daysUsed: number;        // how many days since first use
  isUnlocked: boolean;     // true when daysUsed >= DAYS_REQUIRED
  screenVisible: boolean;
  generate: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
  initFirstUse: () => Promise<void>;
  showScreen: () => void;
  hideScreen: () => void;
}

export const useDnaStore = create<DNAStore>((set, get) => ({
  report: null,
  isGenerating: false,
  daysUsed: 0,
  isUnlocked: false,
  screenVisible: false,

  initFirstUse: async () => {
    let stored = await SecureStore.getItemAsync(FIRST_USE_KEY);
    if (!stored) {
      stored = new Date().toISOString();
      await SecureStore.setItemAsync(FIRST_USE_KEY, stored);
    }
    const firstUse = new Date(stored);
    const now = new Date();
    const days = Math.floor((now.getTime() - firstUse.getTime()) / 86400000);
    set({ daysUsed: days, isUnlocked: days >= DAYS_REQUIRED });
  },

  loadFromStorage: async () => {
    try {
      const raw = await SecureStore.getItemAsync(DNA_STORAGE_KEY);
      if (raw) {
        const report: DNAReport = JSON.parse(raw);
        set({ report });
      }
    } catch {
      // corrupt data — ignore
    }
  },

  generate: async () => {
    set({ isGenerating: true });
    try {
      const result = await api.dna.generate();
      const report: DNAReport = result;
      // Persist locally
      await SecureStore.setItemAsync(DNA_STORAGE_KEY, JSON.stringify(report));
      set({ report, screenVisible: true });
    } catch (err: any) {
      throw err;
    } finally {
      set({ isGenerating: false });
    }
  },

  showScreen: () => set({ screenVisible: true }),
  hideScreen: () => set({ screenVisible: false }),
}));
