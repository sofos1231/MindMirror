import { create } from 'zustand';
import * as FileSystem from 'expo-file-system/legacy';
import { api } from '../services/api';
import type { TimeCapsuleIndexEntry, TimeCapsuleLetter } from '../types';

const INDEX_PATH = FileSystem.documentDirectory + 'capsules_index.json';
const letterPath = (id: string) => FileSystem.documentDirectory + `capsule_${id}.json`;

const DAYS_REQUIRED = 14;
const NOTIFICATION_ID_PREFIX = 'time_capsule_';

async function readIndex(): Promise<TimeCapsuleIndexEntry[]> {
  try {
    const info = await FileSystem.getInfoAsync(INDEX_PATH);
    if (!info.exists) return [];
    const raw = await FileSystem.readAsStringAsync(INDEX_PATH);
    return JSON.parse(raw) ?? [];
  } catch {
    return [];
  }
}

async function writeIndex(entries: TimeCapsuleIndexEntry[]): Promise<void> {
  await FileSystem.writeAsStringAsync(INDEX_PATH, JSON.stringify(entries));
}

interface CapsuleStore {
  index: TimeCapsuleIndexEntry[];
  pendingLetter: TimeCapsuleLetter | null;   // set when a letter becomes deliverable
  composerVisible: boolean;
  isGenerating: boolean;
  daysUsed: number;
  isUnlocked: boolean;

  init: (daysUsed: number) => Promise<void>;
  generate: (deliveryDate: string, dnaSections?: Record<string, string>) => Promise<void>;
  checkDeliveries: () => Promise<void>;
  dismissDelivered: () => void;
  openComposer: () => void;
  closeComposer: () => void;
}

export const useCapsuleStore = create<CapsuleStore>((set, get) => ({
  index: [],
  pendingLetter: null,
  composerVisible: false,
  isGenerating: false,
  daysUsed: 0,
  isUnlocked: false,

  init: async (daysUsed: number) => {
    set({ daysUsed, isUnlocked: daysUsed >= DAYS_REQUIRED });
    const index = await readIndex();
    set({ index });
    get().checkDeliveries();
  },

  generate: async (deliveryDate, dnaSections) => {
    set({ isGenerating: true });
    try {
      const result = await api.capsule.generate({ deliveryDate, dnaSections });

      // Save letter locally (device-encrypted by OS)
      const letter: TimeCapsuleLetter = {
        id: result.id,
        letter: result.letter,
        deliveryDate: result.deliveryDate,
        writtenAt: result.generatedAt,
      };
      await FileSystem.writeAsStringAsync(letterPath(result.id), JSON.stringify(letter));

      // Schedule local notification at delivery date 9:00 AM
      let notificationId: string | null = null;
      try {
        const { scheduleNotificationAsync } = await import('expo-notifications');
        const deliveryMs = new Date(result.deliveryDate + 'T09:00:00').getTime();
        if (deliveryMs > Date.now()) {
          notificationId = await scheduleNotificationAsync({
            identifier: NOTIFICATION_ID_PREFIX + result.id,
            content: {
              title: 'A letter from you.',
              body: `Written ${new Date(result.generatedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}. Ready to read.`,
              data: { type: 'time_capsule', letterId: result.id },
            },
            trigger: { type: 'date', date: new Date(deliveryMs) } as any,
          });
        }
      } catch {
        // notifications not available — delivery falls back to on-open check
      }

      // Update index
      const newEntry: TimeCapsuleIndexEntry = {
        id: result.id,
        deliveryDate: result.deliveryDate,
        writtenAt: result.generatedAt,
        notificationId,
        delivered: false,
      };
      const index = [...(await readIndex()), newEntry];
      await writeIndex(index);
      set({ index, composerVisible: false });
    } finally {
      set({ isGenerating: false });
    }
  },

  checkDeliveries: async () => {
    const today = new Date().toISOString().split('T')[0]!;
    const index = await readIndex();
    const due = index.find((e) => !e.delivered && e.deliveryDate <= today);
    if (!due) return;

    try {
      const raw = await FileSystem.readAsStringAsync(letterPath(due.id));
      const letter: TimeCapsuleLetter = JSON.parse(raw);
      set({ pendingLetter: letter });
    } catch {
      // file missing — mark delivered silently
      const updated = index.map((e) => e.id === due.id ? { ...e, delivered: true } : e);
      await writeIndex(updated);
      set({ index: updated });
    }
  },

  dismissDelivered: async () => {
    const { pendingLetter, index } = get();
    if (!pendingLetter) return;
    const updated = index.map((e) =>
      e.id === pendingLetter.id ? { ...e, delivered: true } : e
    );
    await writeIndex(updated);
    set({ pendingLetter: null, index: updated });
  },

  openComposer: () => set({ composerVisible: true }),
  closeComposer: () => set({ composerVisible: false }),
}));
