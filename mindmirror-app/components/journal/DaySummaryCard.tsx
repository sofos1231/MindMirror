import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import GlassCard from '../ui/GlassCard';
import { COLORS, SPACING } from '../../constants/theme';
import { useLanguageStore } from '../../stores/languageStore';
import type { JournalEntry } from '../../stores/journalStore';

interface DaySummaryCardProps {
  entry: JournalEntry;
}

export default function DaySummaryCard({ entry }: DaySummaryCardProps) {
  const language = useLanguageStore((s) => s.language);

  const dateFormatted = new Date(entry.date + 'T12:00:00').toLocaleDateString(language, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View style={styles.wrapper}>
      <GlassCard style={styles.card}>
        <Text style={styles.date}>{dateFormatted}</Text>

        {entry.mood && (
          <View style={styles.moodBadge}>
            <Text style={styles.moodText}>{entry.mood}</Text>
          </View>
        )}

        {entry.key_topics && entry.key_topics.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.topicsRow}
            contentContainerStyle={styles.topicsContent}
          >
            {entry.key_topics.map((topic, i) => (
              <View key={i} style={styles.topicChip}>
                <Text style={styles.topicText}>{topic}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        <Text style={styles.summary}>{entry.summary}</Text>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  card: {
    padding: 20,
  },
  date: {
    color: COLORS.gold,
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.3,
    marginBottom: 12,
  },
  moodBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212, 175, 55, 0.20)',
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 12,
  },
  moodText: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '600',
  },
  topicsRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  topicsContent: {
    gap: 8,
  },
  topicChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  topicText: {
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  summary: {
    color: COLORS.textPrimary,
    fontSize: 15,
    lineHeight: 23,
  },
});
