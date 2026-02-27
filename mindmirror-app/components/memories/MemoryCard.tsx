import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import GlassCard from '../ui/GlassCard';
import { COLORS, SPACING } from '../../constants/theme';
import { useMemoryStore } from '../../stores/memoryStore';
import { useLanguageStore } from '../../stores/languageStore';
import type { Memory } from '../../stores/memoryStore';

interface MemoryCardProps {
  memory: Memory;
  index: number;
}

export default function MemoryCard({ memory, index }: MemoryCardProps) {
  const { t } = useTranslation();
  const deleteMemory = useMemoryStore((s) => s.deleteMemory);
  const language = useLanguageStore((s) => s.language);

  const dateStr = new Date(memory.created_at).toLocaleDateString(language, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleDelete = () => {
    Alert.alert(t('memories.deleteTitle'), t('memories.deleteMessage'), [
      { text: t('memories.cancel'), style: 'cancel' },
      { text: t('memories.delete'), style: 'destructive', onPress: () => deleteMemory(memory.id) },
    ]);
  };

  return (
    <View style={styles.wrapper}>
      <GlassCard style={styles.card}>
        {/* Gold accent bar */}
        <View style={styles.accentBar} />

        <View style={styles.innerContent}>
          <View style={styles.topRow}>
            {memory.category ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{memory.category}</Text>
              </View>
            ) : (
              <View />
            )}
            <TouchableOpacity onPress={handleDelete} hitSlop={8} activeOpacity={0.5}>
              <Ionicons name="close" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.content}>{memory.content}</Text>
          <Text style={styles.date}>{dateStr}</Text>
        </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.md,
    marginBottom: 14,
  },
  card: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  accentBar: {
    width: 3,
    backgroundColor: 'rgba(212, 175, 55, 0.3)',
    borderRadius: 2,
    marginVertical: 14,
    marginStart: 2,
  },
  innerContent: {
    flex: 1,
    padding: 18,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.goldMuted,
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    color: COLORS.textPrimary,
    fontSize: 15,
    lineHeight: 21,
  },
  date: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'right',
    marginTop: 10,
  },
});
