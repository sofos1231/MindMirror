import { create } from 'zustand';

export interface ProactiveStore {
  // Feature toggles (persisted to profile preferences via API)
  calendarEnabled: boolean;
  photoReflectionEnabled: boolean;
  locationEnabled: boolean;
  dailyQuestionEnabled: boolean;
  notificationHour: number;   // 0–23, default 20 (8pm)
  notificationMinute: number; // 0–59, default 0

  // Runtime permission state
  notificationGranted: boolean;

  // Pending context from notification tap
  pendingContext: string | null;
  pendingPhotoUri: string | null;

  // Actions
  setCalendarEnabled: (v: boolean) => void;
  setPhotoReflectionEnabled: (v: boolean) => void;
  setLocationEnabled: (v: boolean) => void;
  setDailyQuestionEnabled: (v: boolean) => void;
  setNotificationTime: (hour: number, minute: number) => void;
  setNotificationGranted: (v: boolean) => void;
  setPendingContext: (ctx: string | null) => void;
  setPendingPhotoUri: (uri: string | null) => void;
  clearPending: () => void;
}

export const useProactiveStore = create<ProactiveStore>((set) => ({
  calendarEnabled: false,
  photoReflectionEnabled: false,
  locationEnabled: false,
  dailyQuestionEnabled: true,
  notificationHour: 20,
  notificationMinute: 0,
  notificationGranted: false,
  pendingContext: null,
  pendingPhotoUri: null,

  setCalendarEnabled: (v) => set({ calendarEnabled: v }),
  setPhotoReflectionEnabled: (v) => set({ photoReflectionEnabled: v }),
  setLocationEnabled: (v) => set({ locationEnabled: v }),
  setDailyQuestionEnabled: (v) => set({ dailyQuestionEnabled: v }),
  setNotificationTime: (hour, minute) => set({ notificationHour: hour, notificationMinute: minute }),
  setNotificationGranted: (v) => set({ notificationGranted: v }),
  setPendingContext: (ctx) => set({ pendingContext: ctx }),
  setPendingPhotoUri: (uri) => set({ pendingPhotoUri: uri }),
  clearPending: () => set({ pendingContext: null, pendingPhotoUri: null }),
}));
