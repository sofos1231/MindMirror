import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING } from '../../constants/theme';
import type { Message } from '../../stores/chatStore';

interface MessageBubbleProps {
  message: Message;
  index: number;
}

export default function MessageBubble({ message, index }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  const timestamp = new Date(message.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View
      style={[styles.wrapper, isUser ? styles.wrapperUser : styles.wrapperAI]}
    >
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
        {!isUser && (
          <Text style={styles.aiLabel}>{'✦'}</Text>
        )}
        <Text style={styles.messageText}>{message.content}</Text>
      </View>
      <Text
        style={[
          styles.timestamp,
          isUser ? styles.timestampUser : styles.timestampAI,
        ]}
      >
        {timestamp}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 6,
    paddingHorizontal: SPACING.md,
    maxWidth: '78%',
  },
  wrapperUser: {
    alignSelf: 'flex-end',
  },
  wrapperAI: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    backgroundColor: COLORS.userBubble,
    borderColor: COLORS.userBubbleBorder,
    borderWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 20,
  },
  aiBubble: {
    backgroundColor: COLORS.aiBubble,
    borderColor: COLORS.aiBubbleBorder,
    borderWidth: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 4,
  },
  aiLabel: {
    color: COLORS.gold,
    fontSize: 10,
    opacity: 0.6,
    marginBottom: 2,
  },
  messageText: {
    color: COLORS.textPrimary,
    fontSize: 15.5,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
  },
  timestampUser: {
    color: 'rgba(212, 175, 55, 0.4)',
    textAlign: 'right',
  },
  timestampAI: {
    color: COLORS.textMuted,
    textAlign: 'left',
  },
});
