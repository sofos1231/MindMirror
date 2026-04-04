import React, { useEffect, useRef } from 'react';
import { View, Text, AppState, AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';
import { useBiometricStore } from '../stores/biometricStore';
import { useCalendarStore } from '../stores/calendarStore';
import { useObservationStore } from '../stores/observationStore';
import { BiometricLock } from '../components/BiometricLock';
import { COLORS } from '../constants/design';

// ── Notification handler (must be set at module level) ──────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// ─── Error Boundary ───────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null };

  componentDidCatch(error: Error) {
    this.setState({ error });
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: COLORS.void, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: COLORS.primary, padding: 24 }}>
            {(this.state.error as Error).message}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// ─── Root Layout ──────────────────────────────────────────────────────────────
export default function RootLayout() {
  const loadSession = useAuthStore((s) => s.loadSession);
  const sessionDead = useAuthStore((s) => s.sessionDead);
  const { load: loadBiometric, lock, enabled: biometricEnabled } = useBiometricStore();
  const { requestPermission, readTodayEvents, scheduleEveningNotification, setPendingContext } = useCalendarStore();
  const loadObservation = useObservationStore((s) => s.loadToday);

  // Track when app went to background
  const backgroundedAt = useRef<number | null>(null);
  const appStateRef    = useRef<AppStateStatus>(AppState.currentState);

  // ── Auth init ──────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace('/login');
      } else {
        loadSession();
      }
    });
  }, []);

  // ── Session dead: force sign-out and redirect to login ────────────────────
  useEffect(() => {
    if (!sessionDead) return;
    supabase.auth.signOut().finally(() => {
      router.replace('/login');
    });
  }, [sessionDead]);

  // ── Observation: load today's sentence ────────────────────────────────────
  useEffect(() => {
    loadObservation();
  }, []);

  // ── Biometric: load preference ─────────────────────────────────────────────
  useEffect(() => {
    loadBiometric();
  }, []);

  // ── Calendar: request permission + schedule evening notification ───────────
  useEffect(() => {
    const initCalendar = async () => {
      // Request permission on first launch (shows human explanation dialog first)
      await requestPermission();
      // Read today's events and schedule the 7pm notification
      const events = await readTodayEvents();
      await scheduleEveningNotification(events);
    };
    initCalendar();
  }, []);

  // ── Notification response handler (calendar notification tapped) ───────────
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, any>;
      if (data?.type === 'calendar-evening' && data?.context) {
        // Set calendar context so the observation line and chat reflect it
        setPendingContext(data.context as string);
      }
    });
    return () => sub.remove();
  }, []);

  // ── AppState: lock after 30s in background ─────────────────────────────────
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (nextState === 'background' || nextState === 'inactive') {
        // Record when we went to background
        backgroundedAt.current = Date.now();
      } else if (nextState === 'active') {
        // Check if we were in background for more than 30 seconds
        if (backgroundedAt.current !== null) {
          const elapsed = Date.now() - backgroundedAt.current;
          backgroundedAt.current = null;
          if (elapsed > 30_000 && biometricEnabled) {
            lock();
          }
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [biometricEnabled, lock]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <View style={{ flex: 1, backgroundColor: COLORS.void }}>
          <Stack screenOptions={{ headerShown: false }} />
          {/* Biometric lock overlay — renders above all screens */}
          <BiometricLock />
        </View>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
