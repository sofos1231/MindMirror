import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Share,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useJournalStore } from '../../stores/journalStore';

// Modal screen — ObservationLine intentionally omitted

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedEntry, entries, fetchEntries } = useJournalStore();

  useEffect(() => {
    if (!entries.length) fetchEntries();
  }, []);

  // Use selected or most recent entry
  const entry = selectedEntry ?? entries[0] ?? null;

  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  const dismiss = () => router.back();

  const pan = Gesture.Pan()
    .onChange((e) => {
      if (e.translationY > 0) {
        translateY.value = e.translationY;
        opacity.value = Math.max(0.3, 1 - e.translationY / 300);
      }
    })
    .onEnd((e) => {
      if (e.translationY > 80) {
        translateY.value = withSpring(600, { damping: 30, stiffness: 200 });
        opacity.value = withSpring(0, SPRINGS.default, () => runOnJS(dismiss)());
      } else {
        translateY.value = withSpring(0, SPRINGS.default);
        opacity.value = withSpring(1, SPRINGS.default);
      }
    });

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).toUpperCase();
  }

  const handleShare = async () => {
    if (!entry) return;
    try {
      await Share.share({ message: entry.summary });
    } catch {}
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ flex: 1, backgroundColor: '#080808' }, containerStyle]}>
        {/* Pull handle */}
        <View
          style={{
            width: 32,
            height: 2,
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: 1,
            alignSelf: 'center',
            marginTop: insets.top + 12,
            marginBottom: 8,
          }}
        />

        {/* Header */}
        <View style={{ paddingTop: 16, paddingHorizontal: 32, marginBottom: 32 }}>
          <Text style={styles.dateLabel}>
            {entry ? formatDate(entry.date) : '—'}
          </Text>
        </View>

        {/* Body */}
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 32,
            paddingBottom: insets.bottom + 96,
          }}
          showsVerticalScrollIndicator={false}
        >
          {entry ? (
            <Text style={styles.body}>{entry.summary}</Text>
          ) : (
            <Text style={[styles.body, { color: 'rgba(255,255,255,0.2)', fontStyle: 'italic' }]}>
              today is unwritten.
            </Text>
          )}
        </ScrollView>

        {/* Share button */}
        <Pressable
          onPress={handleShare}
          style={[styles.shareButton, { bottom: insets.bottom + 24 }]}
        >
          <Text style={styles.shareIcon}>↑</Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  dateLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.2)',
    fontFamily: FONTS.sans,
  },
  body: {
    fontFamily: FONTS.serif,
    fontSize: 18,
    lineHeight: 18 * 1.95,
    color: 'rgba(255,255,255,0.82)',
  },
  shareButton: {
    position: 'absolute',
    right: 24,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareIcon: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.4)',
  },
});
