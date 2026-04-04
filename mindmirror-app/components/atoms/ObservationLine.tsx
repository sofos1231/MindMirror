import React, { useEffect, useRef } from 'react';
import { Text, Pressable, Share, View } from 'react-native';
import ViewShot from 'react-native-view-shot';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONTS } from '../../constants/design';
import { useCalendarStore } from '../../stores/calendarStore';
import { useLanguageStore } from '../../stores/languageStore';
import { useObservationStore } from '../../stores/observationStore';

export function ObservationLine() {
  const insets = useSafeAreaInsets();
  const todaySentence     = useObservationStore((s) => s.todaySentence);
  const streakDays        = useObservationStore((s) => s.streakDays);
  // Calendar context from notification tap takes precedence over daily observation
  const calendarContext   = useCalendarStore((s) => s.pendingCalendarContext);
  const displaySentence   = calendarContext ?? todaySentence;
  const isRTL             = useLanguageStore((s) => s.isRTL);

  const shotRef = useRef<ViewShot>(null);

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

  const handleLongPress = async () => {
    try {
      const uri = await (shotRef.current as any).capture();
      await Share.share({ url: uri });
    } catch {
      // share cancelled or failed — ignore
    }
  };

  return (
    <>
      {/* Off-screen share card — captured by ViewShot */}
      <ViewShot
        ref={shotRef}
        options={{ format: 'png', quality: 1 }}
        style={{
          position: 'absolute',
          left: -9999,
          top: -9999,
          width: 1080,
          height: 1080,
          backgroundColor: '#0A0A0A',
          padding: 48,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 20,
            color: '#FFFFFF',
            textAlign: 'center',
            lineHeight: 32,
            flex: 1,
            textAlignVertical: 'center',
          }}
        >
          {displaySentence}
        </Text>
        <Text
          style={{
            position: 'absolute',
            bottom: 48,
            fontSize: 12,
            color: 'rgba(255,255,255,0.25)',
            fontFamily: FONTS.serif,
            textAlign: 'center',
            letterSpacing: 2,
          }}
        >
          Anima
        </Text>
      </ViewShot>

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
        pointerEvents="box-none"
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
        <Pressable onLongPress={handleLongPress} delayLongPress={500}>
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 13,
              color: 'rgba(255,255,255,0.2)',
              textAlign: isRTL ? 'right' : 'left',
              letterSpacing: 0.3,
              lineHeight: 18,
            }}
            numberOfLines={2}
          >
            {displaySentence}
          </Text>
        </Pressable>
      </Animated.View>
    </>
  );
}
