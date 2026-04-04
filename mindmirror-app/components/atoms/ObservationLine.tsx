import React, { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONTS } from '../../constants/design';
import { useObservationStore } from '../../stores/observationStore';
import { useCalendarStore } from '../../stores/calendarStore';

export function ObservationLine() {
  const insets = useSafeAreaInsets();
  const todaySentence     = useObservationStore((s) => s.todaySentence);
  const streakDays        = useObservationStore((s) => s.streakDays);
  // Calendar context from notification tap takes precedence over daily observation
  const calendarContext   = useCalendarStore((s) => s.pendingCalendarContext);
  const displaySentence   = calendarContext ?? todaySentence;

  const opacity = useSharedValue(0);
  const prevText = useRef('');

  useEffect(() => {
    opacity.value = withDelay(600, withTiming(1, { duration: 400 }));
  }, []);

  useEffect(() => {
    if (prevText.current !== '' && prevText.current !== displaySentence) {
      opacity.value = withTiming(0, { duration: 150 }, () => {
        opacity.value = withTiming(1, { duration: 300 });
      });
    }
    prevText.current = displaySentence ?? '';
  }, [displaySentence]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  if (!displaySentence) return null;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          paddingTop: insets.top + 12,
          paddingHorizontal: 24,
          zIndex: 50,
          alignItems: 'center',
        },
        animatedStyle,
      ]}
      pointerEvents="none"
    >
      {streakDays > 1 && (
        <Text
          style={{
            position: 'absolute',
            fontSize: 120,
            color: 'rgba(255,255,255,0.03)',
            fontFamily: FONTS.serif,
            top: insets.top - 44,
            letterSpacing: -4,
          }}
        >
          {streakDays}
        </Text>
      )}
      <Text
        style={{
          fontFamily: FONTS.serif,
          fontStyle: 'italic',
          fontSize: 13,
          color: 'rgba(255,255,255,0.2)',
          textAlign: 'center',
          letterSpacing: 0.3,
          lineHeight: 18,
        }}
        numberOfLines={2}
      >
        {displaySentence}
      </Text>
    </Animated.View>
  );
}
