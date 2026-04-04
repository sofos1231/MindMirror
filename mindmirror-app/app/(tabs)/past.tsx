import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Animated from 'react-native-reanimated';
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

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PastScreen() {
  const insets = useSafeAreaInsets();
  const { memories } = useMemoryStore();

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [todayEntry, setTodayEntry] = useState<JournalEntry | null>(null);
  const [pastEntries, setPastEntries] = useState<JournalEntry[]>([]);
  const [generatingEntry, setGeneratingEntry] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const fetched = await api.chapters.getAll();
        setChapters(fetched ?? []);
      } catch { /* fail silently */ }

      try {
        const entries = await api.journal.getEntries();
        const todayStr = today();
        const todayE = entries.find(e => e.date === todayStr) ?? null;
        setTodayEntry(todayE);
        setPastEntries(entries.filter(e => e.date !== todayStr).sort((a, b) => b.date.localeCompare(a.date)));
      } catch { /* fail silently */ }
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

  const currentChapter = chapters.find(c => c.is_current) ?? null;
  const previousChapters = chapters.filter(c => !c.is_current);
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
        {/* Chapters */}
        {currentChapter && (
          <View style={{ marginHorizontal: 24, marginBottom: 40 }}>
            <Text style={{
              fontSize: 11,
              fontFamily: FONTS.sans,
              textTransform: 'uppercase',
              letterSpacing: 1.5,
              color: 'rgba(255,255,255,0.2)',
              marginBottom: 10,
            }}>
              current chapter
            </Text>
            <Text style={{
              fontFamily: FONTS.serif,
              fontSize: 18,
              color: 'rgba(255,255,255,0.85)',
              marginBottom: 6,
            }}>
              {currentChapter.title}
            </Text>
            {currentChapter.summary && (
              <Text style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 14,
                lineHeight: 14 * 1.7,
                color: 'rgba(255,255,255,0.5)',
              }}>
                {currentChapter.summary}
              </Text>
            )}

            {previousChapters.length > 0 && (
              <View style={{ marginTop: 28 }}>
                {previousChapters.map((ch, idx) => (
                  <View key={ch.id}>
                    {idx > 0 && (
                      <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 16 }} />
                    )}
                    <Text style={{
                      fontFamily: FONTS.serif,
                      fontSize: 15,
                      color: 'rgba(255,255,255,0.6)',
                      marginBottom: 4,
                    }}>
                      {ch.title}
                    </Text>
                    {ch.summary && (
                      <Text style={{
                        fontFamily: FONTS.serif,
                        fontStyle: 'italic',
                        fontSize: 13,
                        lineHeight: 13 * 1.7,
                        color: 'rgba(255,255,255,0.35)',
                      }}>
                        {ch.summary}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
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
