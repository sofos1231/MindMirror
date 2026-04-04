import { create } from 'zustand';
import { Platform, Alert } from 'react-native';
import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';

// ─── Constants ─────────────────────────────────────────────────────────────────
const PERM_ASKED_KEY = 'anima_cal_perm_asked';

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  try {
    const SecureStore = await import('expo-secure-store');
    return SecureStore.getItemAsync(key);
  } catch { return null; }
}

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try { localStorage.setItem(key, value); } catch {}
    return;
  }
  try {
    const SecureStore = await import('expo-secure-store');
    await SecureStore.setItemAsync(key, value);
  } catch {}
}

// ─── Types ─────────────────────────────────────────────────────────────────────

interface CalendarEvent {
  title: string;
  startTime: Date;
}

interface CalendarState {
  permissionGranted: boolean;
  // The notification context set when user taps a calendar notification.
  // This is used to pre-fill the chat and update the observation line.
  pendingCalendarContext: string | null;

  requestPermission: () => Promise<void>;
  readTodayEvents: () => Promise<CalendarEvent[]>;
  scheduleEveningNotification: (events: CalendarEvent[]) => Promise<void>;
  clearPendingContext: () => void;
  setPendingContext: (ctx: string) => void;
}

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useCalendarStore = create<CalendarState>((set, get) => ({
  permissionGranted: false,
  pendingCalendarContext: null,

  requestPermission: async () => {
    if (Platform.OS === 'web') return;

    // Don't ask again if user previously denied
    const alreadyAsked = await secureGet(PERM_ASKED_KEY);
    if (alreadyAsked === 'denied') return;

    // Show human explanation before the system popup
    if (alreadyAsked !== 'granted') {
      await new Promise<void>((resolve) => {
        Alert.alert(
          'Your calendar, your context',
          'Anima can see your calendar to understand your day better — never to store your events.',
          [
            {
              text: 'Allow',
              onPress: () => resolve(),
            },
            {
              text: 'Not now',
              style: 'cancel',
              onPress: () => {
                secureSet(PERM_ASKED_KEY, 'denied').then(() => resolve());
              },
            },
          ],
        );
      });
    }

    const alreadyDenied = await secureGet(PERM_ASKED_KEY);
    if (alreadyDenied === 'denied') return;

    const { status } = await Calendar.requestCalendarPermissionsAsync();
    if (status === 'granted') {
      await secureSet(PERM_ASKED_KEY, 'granted');
      set({ permissionGranted: true });
    } else {
      await secureSet(PERM_ASKED_KEY, 'denied');
    }
  },

  readTodayEvents: async (): Promise<CalendarEvent[]> => {
    if (Platform.OS === 'web') return [];
    // Check current permission status (in case already granted on a previous session)
    const { status } = await Calendar.getCalendarPermissionsAsync();
    if (status !== 'granted') return [];

    // PRIVACY: Calendar event titles are read only in memory for notification text.
    // They are NEVER sent to the server, NEVER saved to Supabase, and NEVER
    // included in memory extraction or any AI prompt. They are discarded after
    // the notification is scheduled.
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfDay   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    try {
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const calendarIds = calendars.map((c) => c.id);
      if (calendarIds.length === 0) return [];

      const events = await Calendar.getEventsAsync(calendarIds, startOfDay, endOfDay);

      // Only title + start time — nothing else
      return events
        .filter((e) => e.title && e.title.trim().length > 0)
        .map((e) => ({
          title: e.title,
          startTime: new Date(e.startDate),
        }))
        .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    } catch (err) {
      console.log('[CALENDAR] readTodayEvents error:', err);
      return [];
    }
  },

  scheduleEveningNotification: async (events: CalendarEvent[]) => {
    if (Platform.OS === 'web') return;

    const now = new Date();
    const sevenPm = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 0, 0);

    // Only schedule if it's before 7pm today
    if (now >= sevenPm) return;

    const secondsUntil7pm = Math.floor((sevenPm.getTime() - now.getTime()) / 1000);

    // Cancel any previously scheduled calendar notification
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      if ((n.content.data as any)?.type === 'calendar-evening') {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
    }

    if (events.length === 0) {
      // No events — no notification per spec
      return;
    }

    let body: string;
    let context: string;

    if (events.length >= 3) {
      body    = 'you had a full day. how are you actually feeling?';
      context = 'you had a full day today.';
    } else {
      // 1 or 2 events — use the last event title
      const lastEvent = events[events.length - 1];
      const title = lastEvent.title.toLowerCase();

      // Determine time of day label
      const hour = lastEvent.startTime.getHours();
      const timeLabel = hour < 12 ? 'this morning' : hour < 17 ? 'this afternoon' : 'this evening';

      body    = `how did ${lastEvent.title} go today?`;
      context = `you had ${title} ${timeLabel}.`;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'anima',
        body,
        data: {
          type: 'calendar-evening',
          context,
        },
        sound: false,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: secondsUntil7pm },
    });

    console.log('[CALENDAR] scheduled 7pm notification in', secondsUntil7pm, 'seconds:', body);
  },

  clearPendingContext: () => set({ pendingCalendarContext: null }),

  setPendingContext: (ctx: string) => set({ pendingCalendarContext: ctx }),
}));
