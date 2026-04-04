import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, FONTS } from '../../constants/design';
import { useFadeOnSwitch } from './_layout';
import { api } from '../../services/api';
import type { Chapter, JournalEntry } from '../../types';

import { StarField } from '../../components/atoms/StarField';
import { ObservationLine } from '../../components/atoms/ObservationLine';
import { useMemoryStore } from '../../stores/memoryStore';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function today(): string {
  return new Date().toISOString().split('T')[0];
}

function daysAgo(isoDate: string): number {
  return Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24));
}

function relativeLabel(isoDate: string): string {
  const d = daysAgo(isoDate);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 7)
    return new Date(isoDate).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  if (d < 14) return 'last week';
  const w = Math.floor(d / 7);
  if (w < 5) return `${w} weeks ago`;
  return `${Math.floor(d / 30)} months ago`;
}

function entryTitle(entry: JournalEntry): string {
  if (entry.key_topics?.length > 0) {
    return entry.key_topics.slice(0, 3).join(' · ');
  }
  const words = (entry.summary ?? '').split(' ').slice(0, 3);
  return words.join(' ');
}

function daysUntil(isoDate: string): number {
  return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PastScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { memories } = useMemoryStore();

  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null);
  const [todayEntry, setTodayEntry] = useState<JournalEntry | null>(null);
  const [pastEntries, setPastEntries] = useState<JournalEntry[]>([]);
  const [capsule, setCapsule] = useState<{ id: string; delivery_date: string; created_at: string } | null>(null);
  const [generatingEntry, setGeneratingEntry] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [chapters, entries, capsules] = await Promise.all([
          api.chapters.getAll(),
          api.journal.getEntries(),
          api.capsule.getAll(),
        ]);

        const current = chapters.find(c => c.is_current) ?? null;
        setActiveChapter(current);

        const todayStr = today();
        const todayE = entries.find(e => e.date === todayStr) ?? null;
        setTodayEntry(todayE);
        setPastEntries(entries.filter(e => e.date !== todayStr).sort((a, b) => b.date.localeCompare(a.date)));

        const future = capsules.filter(c => new Date(c.delivery_date) > new Date());
        setCapsule(future[0] ?? null);
      } catch {
        // fail silently
      }
    })();
  }, []);

  const generateTodayEntry = async () => {
    setGeneratingEntry(true);
    try {
      const entry = await api.journal.generate();
      setTodayEntry(entry);
    } catch {
      // fail silently
    } finally {
      setGeneratingEntry(false);
    }
  };

  const chapterDays = activeChapter ? daysAgo(activeChapter.created_at) : 0;
  const fadeStyle = useFadeOnSwitch();

  return (
    <Animated.View style={[{ flex: 1, backgroundColor: COLORS.void }, fadeStyle]}>
      <StarField count={memories.length} />
      <ObservationLine />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 56,
          paddingBottom: insets.bottom + 96,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Chapter pill */}
        {activeChapter && (
          <Pressable
            onPress={() => router.push('/(tabs)/you')}
            style={{
              alignSelf: 'flex-start',
              marginHorizontal: 24,
              marginBottom: 32,
              backgroundColor: 'rgba(255,255,255,0.04)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
              borderRadius: 999,
              paddingHorizontal: 16,
              paddingVertical: 8,
            }}
          >
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 13,
                color: 'rgba(255,255,255,0.5)',
              }}
            >
              {activeChapter.title} · {chapterDays} days
            </Text>
          </Pressable>
        )}

        {/* Today's entry */}
        {todayEntry ? (
          <Pressable
            style={{ marginHorizontal: 24, marginBottom: 40 }}
            onPress={() => router.push(`/(tabs)/journal` as any)}
          >
            <Text
              style={{
                fontSize: 12,
                fontFamily: FONTS.sans,
                textTransform: 'uppercase',
                letterSpacing: 2,
                color: 'rgba(255,255,255,0.2)',
                marginBottom: 12,
              }}
            >
              {new Date(todayEntry.date).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              }).toUpperCase()}
            </Text>

            {/* Fading preview */}
            <View style={{ maxHeight: 120, overflow: 'hidden' }}>
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontSize: 17,
                  lineHeight: 17 * 1.75,
                  color: 'rgba(255,255,255,0.75)',
                }}
                numberOfLines={4}
              >
                {todayEntry.summary}
              </Text>
            </View>
          </Pressable>
        ) : (
          <View style={{ marginHorizontal: 24, marginBottom: 40, alignItems: 'center' }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 15,
                color: 'rgba(255,255,255,0.2)',
                marginBottom: 16,
              }}
            >
              today is unwritten.
            </Text>

            {generatingEntry ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Pressable onPress={generateTodayEntry}>
                <Text
                  style={{
                    fontSize: 13,
                    color: COLORS.primary,
                    fontFamily: FONTS.sans,
                  }}
                >
                  write it now →
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Time capsule */}
        {capsule && (
          <View
            style={{
              marginHorizontal: 24,
              marginBottom: 40,
              backgroundColor: 'rgba(255,255,255,0.03)',
              borderLeftWidth: 2,
              borderLeftColor: 'rgba(255,45,85,0.4)',
              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                color: 'rgba(255,255,255,0.2)',
                textTransform: 'uppercase',
                letterSpacing: 1.5,
                marginBottom: 8,
                fontFamily: FONTS.sans,
              }}
            >
              a letter opens in
            </Text>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 32,
                fontWeight: '300',
                color: 'rgba(255,255,255,0.88)',
              }}
            >
              {daysUntil(capsule.delivery_date)} days
            </Text>
          </View>
        )}

        {/* Past entries */}
        {pastEntries.map((entry) => (
          <Pressable
            key={entry.id}
            onPress={() => router.push(`/(tabs)/journal` as any)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderBottomWidth: 0.5,
              borderBottomColor: 'rgba(255,255,255,0.05)',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                color: 'rgba(255,255,255,0.3)',
                fontFamily: FONTS.sans,
              }}
            >
              {relativeLabel(entry.date)}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: 'rgba(255,255,255,0.5)',
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
              }}
            >
              {entryTitle(entry)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </Animated.View>
  );
}
