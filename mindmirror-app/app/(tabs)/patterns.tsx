import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useShadowStore } from '../../stores/shadowStore';
import { useInsightsStore } from '../../stores/insightsStore';
import { api } from '../../services/api';
import type { JournalEntry, ShadowTopic, Insight } from '../../types';
import { ObservationLine } from '../../components/atoms/ObservationLine';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const EMOTION_WORDS = [
  'anxious', 'afraid', 'angry', 'sad', 'grief', 'lonely', 'exhausted',
  'frustrated', 'overwhelmed', 'restless', 'numb', 'hopeful', 'content',
  'curious', 'excited', 'grateful', 'peaceful', 'proud', 'joyful', 'happy',
];

function findEmotionWord(text: string): string | null {
  const lower = text.toLowerCase();
  return EMOTION_WORDS.find((w) => lower.includes(w)) ?? null;
}

function renderMoodSentence(sentence: string, emotionWord: string | null) {
  if (!emotionWord) {
    return (
      <Text style={styles.moodText}>{sentence}</Text>
    );
  }
  const idx = sentence.toLowerCase().indexOf(emotionWord);
  if (idx === -1) return <Text style={styles.moodText}>{sentence}</Text>;

  return (
    <Text style={styles.moodText}>
      {sentence.slice(0, idx)}
      <Text style={{ color: COLORS.primary }}>{sentence.slice(idx, idx + emotionWord.length)}</Text>
      {sentence.slice(idx + emotionWord.length)}
    </Text>
  );
}

function daysAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24)));
}

// ─── Shadow pill ──────────────────────────────────────────────────────────────
interface ShadowPillProps {
  topic: ShadowTopic;
  onResolve: () => void;
}

function ShadowPill({ topic, onResolve }: ShadowPillProps) {
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const handleLongPress = () => {
    scale.value = withTiming(0.92, { duration: 100 });
    opacity.value = withTiming(0, { duration: 300 }, () => {
      // resolved on JS thread after animation
    });
    setTimeout(onResolve, 300);
  };

  return (
    <Animated.View style={[styles.shadowPill, style]}>
      <Pressable
        onLongPress={handleLongPress}
        delayLongPress={600}
        style={{ flexDirection: 'row', alignItems: 'center' }}
      >
        <Text style={styles.shadowPillText}>{topic.topic.toLowerCase()}</Text>
        <Text style={styles.shadowCount}>×{topic.mention_count}</Text>
      </Pressable>
    </Animated.View>
  );
}

// ─── Mood circles ─────────────────────────────────────────────────────────────
interface MoodCirclesProps {
  entries: JournalEntry[];
}

function MoodCircles({ entries }: MoodCirclesProps) {
  const intensities = Array.from({ length: 7 }, (_, i) => {
    const entry = entries[i];
    if (!entry?.mood) return 0;
    const POSITIVE = ['happy', 'joyful', 'grateful', 'hopeful', 'content', 'excited', 'peaceful', 'proud'];
    const mood = entry.mood.toLowerCase();
    if (POSITIVE.some((w) => mood.includes(w))) return 0.8;
    return 0.45;
  });

  return (
    <View style={styles.circlesRow}>
      {intensities.map((intensity, i) => (
        <View
          key={i}
          style={[
            styles.moodCircle,
            {
              backgroundColor:
                intensity > 0
                  ? `rgba(255,45,85,${intensity})`
                  : 'rgba(255,255,255,0.08)',
            },
          ]}
        />
      ))}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PatternsScreen() {
  const insets = useSafeAreaInsets();
  const { topics, fetchTopics, resolve } = useShadowStore();
  const { insights, fetchInsights } = useInsightsStore();
  const [entries, setEntries] = useState<JournalEntry[]>([]);

  useEffect(() => {
    fetchTopics();
    fetchInsights();
    (async () => {
      try {
        const all = await api.journal.getEntries();
        setEntries(all.slice(0, 7));
      } catch {}
    })();
  }, []);

  // Build mood sentence from most recent journal entry
  const latestMood = entries[0]?.mood ?? null;
  const moodSentence = latestMood
    ? `you've been carrying a ${latestMood.toLowerCase()} energy lately.`
    : 'your emotional weather is still settling.';
  const emotionWord = findEmotionWord(moodSentence);

  const patternCards = insights.slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.void }}>
      <ObservationLine />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 96,
          paddingHorizontal: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Things left unsaid */}
        <Text style={styles.sectionLabel}>things left unsaid</Text>

        {topics.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingRight: 24 }}
            style={{ marginHorizontal: -24, paddingHorizontal: 24, marginBottom: 40 }}
          >
            {topics.map((topic) => (
              <ShadowPill
                key={topic.id}
                topic={topic}
                onResolve={() => resolve(topic.id)}
              />
            ))}
          </ScrollView>
        ) : (
          <Text style={[styles.emptyText, { marginBottom: 40 }]}>nothing avoided yet.</Text>
        )}

        {/* Mood sentence */}
        <View style={{ marginBottom: 16 }}>
          {renderMoodSentence(moodSentence, emotionWord)}
        </View>
        <MoodCircles entries={entries} />

        {/* Pattern cards */}
        <View style={{ marginTop: 24 }}>
          {patternCards.map((insight) => (
            <View key={insight.id} style={styles.patternCard}>
              <Text style={styles.patternText}>{insight.pattern}</Text>
              <Text style={styles.patternMeta}>noticed {daysAgo(insight.created_at)} days ago</Text>
            </View>
          ))}
          {patternCards.length === 0 && (
            <Text style={styles.emptyText}>patterns emerge as you keep talking.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.2)',
    marginBottom: 16,
    fontFamily: FONTS.sans,
  },
  shadowPill: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  shadowPillText: {
    fontSize: 13,
    fontFamily: FONTS.serif,
    color: 'rgba(255,255,255,0.6)',
  },
  shadowCount: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.2)',
    fontFamily: FONTS.sans,
    marginLeft: 8,
  },
  moodText: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 17,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 17 * 1.7,
  },
  circlesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
  },
  moodCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  patternCard: {
    paddingBottom: 24,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    marginBottom: 24,
  },
  patternText: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 15 * 1.7,
  },
  patternMeta: {
    fontSize: 11,
    color: COLORS.textGhost,
    fontFamily: FONTS.sans,
    marginTop: 8,
  },
  emptyText: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 13,
    color: 'rgba(255,255,255,0.18)',
  },
});
