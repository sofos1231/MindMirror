import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../stores/authStore';
import { COLORS } from '../constants/design';

export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading       = useAuthStore((s) => s.isLoading);

  // null = not yet checked, true/false = resolved
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    SecureStore.getItemAsync('onboarding_complete').then((val) => {
      setOnboardingDone(val === 'true');
    });
  }, [isAuthenticated]);

  const stillChecking = isAuthenticated && onboardingDone === null;

  if (isLoading || stillChecking) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.void, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.textGhost} />
      </View>
    );
  }

  if (!isAuthenticated) return <Redirect href="/login" />;

  return <Redirect href={onboardingDone ? '/(tabs)' : '/onboarding'} />;
}
