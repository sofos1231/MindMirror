import React, { useCallback } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ThemedText from '../../components/ui/ThemedText';
import MemoryCard from '../../components/memories/MemoryCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useMemoryStore } from '../../stores/memoryStore';
import { COLORS, SPACING } from '../../constants/theme';
import type { Memory } from '../../stores/memoryStore';

function EmptyState() {
  const { t } = useTranslation();
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons name="bulb-outline" size={36} color={COLORS.gold} />
      </View>
      <ThemedText variant="heading" style={styles.emptyTitle}>
        {t('memories.emptyTitle')}
      </ThemedText>
      <Text style={styles.emptySubtitle}>
        {t('memories.emptySubtitle')}
      </Text>
    </View>
  );
}

export default function MemoriesScreen() {
  const { t } = useTranslation();
  const { memories, isLoading, fetchMemories } = useMemoryStore();

  useFocusEffect(
    useCallback(() => {
      fetchMemories();
    }, [])
  );

  const renderItem = ({ item, index }: { item: Memory; index: number }) => (
    <MemoryCard memory={item} index={index} />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('memories.headerTitle')}</Text>
        <Text style={styles.headerSubtitle}>{t('memories.headerSubtitle')}</Text>
      </View>

      {/* Content */}
      {isLoading && memories.length === 0 ? (
        <LoadingSpinner />
      ) : memories.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={memories}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={fetchMemories}
              tintColor={COLORS.gold}
              colors={[COLORS.gold]}
            />
          }
        />
      )}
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
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 4,
  },
  list: {
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.goldSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderGoldSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
