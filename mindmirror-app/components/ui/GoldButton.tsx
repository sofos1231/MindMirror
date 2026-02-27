import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { COLORS, SPACING, FONTS, SHADOWS } from '../../constants/theme';

interface GoldButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export default function GoldButton({
  title,
  onPress,
  variant = 'solid',
  disabled = false,
  loading = false,
  style,
}: GoldButtonProps) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const isSolid = variant === 'solid';

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isSolid ? styles.solid : styles.outline,
        disabled && styles.disabled,
        SHADOWS.subtle,
        style,
      ]}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          color={isSolid ? COLORS.bgPrimary : COLORS.gold}
          size="small"
        />
      ) : (
        <Text
          style={[
            styles.text,
            isSolid ? styles.solidText : styles.outlineText,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  solid: {
    backgroundColor: COLORS.gold,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  solidText: {
    color: COLORS.bgPrimary,
  },
  outlineText: {
    color: COLORS.gold,
  },
});
