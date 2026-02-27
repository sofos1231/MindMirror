import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ThemedText from '../../components/ui/ThemedText';
import MessageBubble from '../../components/chat/MessageBubble';
import TypingIndicator from '../../components/chat/TypingIndicator';
import ChatInput from '../../components/chat/ChatInput';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import LanguageSelector from '../../components/settings/LanguageSelector';
import { useChatStore } from '../../stores/chatStore';
import { COLORS, SPACING } from '../../constants/theme';
import type { Message } from '../../stores/chatStore';

function EmptyState({ onSuggestionPress }: { onSuggestionPress: (text: string) => void }) {
  const { t } = useTranslation();
  const suggestions = [t('chat.suggestion1'), t('chat.suggestion2'), t('chat.suggestion3')];

  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>{'✦'}</Text>
      <ThemedText variant="heading" style={styles.emptyTitle}>
        {t('chat.welcomeTitle')}
      </ThemedText>
      <Text style={styles.emptySubtitle}>
        {t('chat.welcomeSubtitle')}
      </Text>
      <View style={styles.suggestions}>
        {suggestions.map((s) => (
          <TouchableOpacity
            key={s}
            style={styles.suggestionChip}
            onPress={() => onSuggestionPress(s)}
            activeOpacity={0.7}
          >
            <Text style={styles.suggestionText}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { t } = useTranslation();
  const { messages, isLoading, isSending, fetchMessages, sendMessage } = useChatStore();
  const flatListRef = useRef<FlatList<Message>>(null);
  const [showLanguage, setShowLanguage] = useState(false);

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleSend = useCallback((text: string) => {
    sendMessage(text);
  }, [sendMessage]);

  const renderItem = ({ item, index }: { item: Message; index: number }) => (
    <MessageBubble message={item} index={index} />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text style={styles.headerTitle}>{t('chat.headerTitle')}</Text>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowLanguage(true)}
            hitSlop={12}
          >
            <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Messages */}
        {isLoading ? (
          <LoadingSpinner />
        ) : messages.length === 0 ? (
          <EmptyState onSuggestionPress={handleSend} />
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            inverted={false}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
            ListFooterComponent={isSending ? <TypingIndicator /> : null}
          />
        )}

        {/* Input */}
        <ChatInput onSend={handleSend} disabled={isSending} />
      </KeyboardAvoidingView>

      <LanguageSelector
        visible={showLanguage}
        onClose={() => setShowLanguage(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.15)',
  },
  headerSpacer: {
    width: 28,
  },
  headerTitle: {
    color: COLORS.gold,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 1,
  },
  headerButton: {
    width: 28,
    alignItems: 'center',
  },
  messagesList: {
    paddingVertical: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyIcon: {
    color: COLORS.gold,
    fontSize: 48,
    marginBottom: SPACING.lg,
    opacity: 0.8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '500',
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: COLORS.textSecondary,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  suggestionChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: COLORS.borderGoldSubtle,
    borderRadius: 50,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  suggestionText: {
    color: COLORS.gold,
    fontSize: 14,
  },
});
