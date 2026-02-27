import React, { useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import GlassCard from '../../components/ui/GlassCard';
import DaySummaryCard from '../../components/journal/DaySummaryCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useJournalStore } from '../../stores/journalStore';
import { COLORS, SPACING, FONTS } from '../../constants/theme';

const calendarTheme = {
  backgroundColor: 'transparent',
  calendarBackground: 'transparent',
  dayTextColor: COLORS.textPrimary,
  textDisabledColor: COLORS.textMuted,
  monthTextColor: COLORS.textPrimary,
  textMonthFontWeight: '500' as const,
  textMonthFontSize: 18,
  textDayFontSize: 14,
  textDayHeaderFontSize: 12,
  todayTextColor: COLORS.gold,
  todayBackgroundColor: 'rgba(212, 175, 55, 0.15)',
  selectedDayBackgroundColor: COLORS.gold,
  selectedDayTextColor: COLORS.bgPrimary,
  dotColor: COLORS.gold,
  selectedDotColor: COLORS.bgPrimary,
  arrowColor: COLORS.gold,
  textSectionTitleColor: COLORS.textMuted,
  'stylesheet.calendar.header': {
    dayTextAtIndex0: { color: COLORS.textMuted },
    dayTextAtIndex6: { color: COLORS.textMuted },
  },
};

export default function JournalScreen() {
  const { t } = useTranslation();
  const {
    entries,
    selectedDate,
    selectedEntry,
    isLoading,
    isGenerating,
    fetchEntries,
    selectDate,
    generateEntry,
  } = useJournalStore();

  useEffect(() => {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    fetchEntries(month);
  }, []);

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};

    entries.forEach((entry) => {
      marks[entry.date] = {
        marked: true,
        dotColor: COLORS.gold,
      };
    });

    if (selectedDate) {
      marks[selectedDate] = {
        ...marks[selectedDate],
        selected: true,
        selectedColor: COLORS.gold,
        selectedTextColor: COLORS.bgPrimary,
      };
    }

    return marks;
  }, [entries, selectedDate]);

  const handleDayPress = useCallback((day: DateData) => {
    selectDate(day.dateString);
  }, []);

  const handleMonthChange = useCallback((month: DateData) => {
    const m = `${month.year}-${String(month.month).padStart(2, '0')}`;
    fetchEntries(m);
  }, []);

  const handleGenerate = () => {
    const date = selectedDate ?? new Date().toISOString().split('T')[0];
    generateEntry(date);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('journal.headerTitle')}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Calendar */}
        <GlassCard style={styles.calendarCard}>
          <Calendar
            theme={calendarTheme}
            markedDates={markedDates}
            onDayPress={handleDayPress}
            onMonthChange={handleMonthChange}
            enableSwipeMonths
          />
        </GlassCard>

        {/* Generate button */}
        <View style={styles.generateRow}>
          <View>
            <TouchableOpacity
              style={styles.generateButton}
              onPress={isGenerating ? undefined : handleGenerate}
              activeOpacity={0.7}
              disabled={isGenerating}
            >
              <Text style={styles.generateIcon}>{'✦'}</Text>
              <Text style={styles.generateText}>
                {isGenerating ? t('journal.generating') : t('journal.generateSummary')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Day summary */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner />
          </View>
        ) : selectedDate && selectedEntry ? (
          <DaySummaryCard entry={selectedEntry} key={selectedEntry.id} />
        ) : selectedDate ? (
          <View style={styles.noEntry}>
            <Ionicons name="document-text-outline" size={24} color={COLORS.textMuted} />
            <Text style={styles.noEntryText}>{t('journal.noSession')}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    alignItems: 'center',
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  headerTitle: {
    color: COLORS.gold,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  calendarCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  generateRow: {
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: COLORS.borderGoldSubtle,
    borderRadius: 50,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  generateIcon: {
    color: COLORS.gold,
    fontSize: 14,
  },
  generateText: {
    color: COLORS.gold,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  loadingContainer: {
    paddingTop: SPACING.xl,
  },
  noEntry: {
    alignItems: 'center',
    paddingTop: SPACING.xl,
    gap: SPACING.sm,
  },
  noEntryText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
});
