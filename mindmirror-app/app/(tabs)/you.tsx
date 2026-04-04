import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useFadeOnSwitch } from './_layout';
import { api } from '../../services/api';
import type { Portrait, Chapter, UserProfile } from '../../types';

import { ObservationLine } from '../../components/atoms/ObservationLine';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function accountAgeDays(createdAt: string): number {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24));
}

function weekdayLabel(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
}

// ─── Row component ─────────────────────────────────────────────────────────────
interface RowProps {
  label: string;
  locked?: boolean;
  unlockDays?: number;
  onPress: () => void;
  showChevron?: boolean;
}

function SectionRow({ label, locked, unlockDays, onPress, showChevron = true }: RowProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Pressable
      onPress={locked ? undefined : onPress}
      onPressIn={() => {
        scale.value = withTiming(0.99, { duration: 0 });
        opacity.value = withTiming(0.5, { duration: 0 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, SPRINGS.default);
        opacity.value = withSpring(1, SPRINGS.default);
      }}
    >
      <Animated.View
        style={[
          {
            height: 56,
            paddingHorizontal: 24,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
          style,
        ]}
      >
        <Text
          style={{
            fontSize: 16,
            color: locked ? 'rgba(255,255,255,0.21)' : 'rgba(255,255,255,0.7)',
            fontFamily: FONTS.sans,
          }}
        >
          {label}
        </Text>

        {locked && unlockDays !== undefined ? (
          <Text
            style={{
              fontSize: 12,
              color: 'rgba(255,255,255,0.2)',
              fontFamily: FONTS.sans,
            }}
          >
            unlocks in {unlockDays} days
          </Text>
        ) : showChevron ? (
          <View
            style={{
              width: 8,
              height: 8,
              borderTopWidth: 1,
              borderRightWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
              transform: [{ rotate: '45deg' }],
            }}
          />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

function Hairline() {
  return (
    <View
      style={{
        height: 0.5,
        backgroundColor: 'rgba(255,255,255,0.05)',
      }}
    />
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function YouScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [portrait, setPortrait] = useState<Portrait | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, prof] = await Promise.all([
          api.portrait.getLatest(),
          api.profile.get(),
        ]);
        setPortrait(p);
        setProfile(prof);
      } catch {
        // fail silently
      }
    })();
  }, []);

  const ageDays = profile?.created_at ? accountAgeDays(profile.created_at) : 0;
  const dnaDaysLeft = Math.max(0, 30 - ageDays);
  const auditDaysLeft = Math.max(0, 180 - ageDays);
  const dnaLocked = ageDays < 30;
  const auditLocked = ageDays < 180;

  const portraitWeekday = portrait?.week_start ? weekdayLabel(portrait.week_start) : '';
  const fadeStyle = useFadeOnSwitch();

  return (
    <Animated.View style={[{ flex: 1, backgroundColor: COLORS.void }, fadeStyle]}>
      <ObservationLine />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 56,
          paddingBottom: insets.bottom + 96,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Portrait */}
        <View style={{ paddingHorizontal: 24, marginBottom: 48 }}>
          {portrait ? (
            <>
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontSize: 18,
                  lineHeight: 18 * 1.9,
                  color: 'rgba(255,255,255,0.80)',
                }}
              >
                {portrait.portrait}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.15)',
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  marginTop: 12,
                }}
              >
                updated {portraitWeekday}
              </Text>
            </>
          ) : (
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 18,
                lineHeight: 18 * 1.9,
                color: 'rgba(255,255,255,0.15)',
              }}
            >
              your portrait is being written.
            </Text>
          )}
        </View>

        {/* Section rows */}
        <SectionRow
          label="memories"
          onPress={() => router.push('/(tabs)/memories' as any)}
        />
        <Hairline />
        <SectionRow
          label="world"
          onPress={() => router.push('/(tabs)/world' as any)}
        />
        <Hairline />
        <SectionRow
          label="patterns"
          onPress={() => router.push('/(tabs)/patterns' as any)}
        />
        <Hairline />
        <SectionRow
          label="my dna"
          locked={dnaLocked}
          unlockDays={dnaDaysLeft}
          onPress={() => {/* DNA sheet */}}
        />
        <Hairline />
        <SectionRow
          label="chapters"
          onPress={() => router.push('/(tabs)/past' as any)}
        />
        <Hairline />
        <SectionRow
          label="audit"
          locked={auditLocked}
          unlockDays={auditDaysLeft}
          onPress={() => {/* Audit sheet */}}
        />

        {/* Settings */}
        <View style={{ marginTop: 40, paddingHorizontal: 24 }}>
          <Pressable onPress={() => router.push('/(tabs)/settings' as any)}>
            <Text
              style={{
                fontSize: 14,
                color: 'rgba(255,255,255,0.3)',
                fontFamily: FONTS.sans,
              }}
            >
              settings
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
