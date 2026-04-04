import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Share,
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
import { captureRef } from 'react-native-view-shot';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function accountAgeDays(createdAt: string): number {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24));
}

function portraitDateLabel(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).toLowerCase();
}

// ─── Portrait history entry ────────────────────────────────────────────────────
function PortraitHistoryEntry({ item }: { item: Portrait }) {
  const [expanded, setExpanded] = useState(false);
  const opacity = useSharedValue(0);
  const expandedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const firstSentence = item.portrait.match(/^[^.!?]+[.!?]/)?.[0] ?? item.portrait;

  const toggle = () => {
    if (!expanded) {
      setExpanded(true);
      opacity.value = withTiming(1, { duration: 300 });
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      setTimeout(() => setExpanded(false), 200);
    }
  };

  return (
    <Pressable onPress={toggle} style={{ paddingHorizontal: 24, paddingVertical: 14 }}>
      <Text style={{ fontFamily: FONTS.serif, fontStyle: 'italic', fontSize: 11,
        color: 'rgba(255,255,255,0.2)', marginBottom: 6 }}>
        {portraitDateLabel(item.created_at)}
      </Text>
      <Text style={{ fontFamily: FONTS.serif, fontSize: 15, lineHeight: 15 * 1.8,
        color: 'rgba(255,255,255,0.45)' }}>
        {firstSentence}
      </Text>
      {expanded && (
        <Animated.Text style={[{ fontFamily: FONTS.serif, fontSize: 15, lineHeight: 15 * 1.8,
          color: 'rgba(255,255,255,0.45)', marginTop: 4 }, expandedStyle]}>
          {item.portrait.slice(firstSentence.length).trim()}
        </Animated.Text>
      )}
    </Pressable>
  );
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
  const [history, setHistory] = useState<Portrait[]>([]);

  const shareCardRef = useRef<View>(null);

  const handleSharePortrait = async () => {
    if (!portrait) return;
    try {
      const uri = await captureRef(shareCardRef, { format: 'png', quality: 1 });
      await Share.share({ url: uri });
    } catch {
      // fail silently
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [p, prof, hist] = await Promise.all([
          api.portrait.getLatest(),
          api.profile.get(),
          api.portrait.history(),
        ]);
        setPortrait(p);
        setProfile(prof);
        setHistory((hist ?? []).slice(1)); // drop index 0 — same as current portrait
      } catch {
        // fail silently
      }
    })();
  }, []);

  const ageDays = profile?.created_at ? accountAgeDays(profile.created_at) : 0;
  const auditDaysLeft = Math.max(0, 180 - ageDays);
  const auditLocked = ageDays < 180;

  const portraitLabel = portrait?.created_at ? portraitDateLabel(portrait.created_at) : 'this week';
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
              <Pressable onLongPress={handleSharePortrait}>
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
              </Pressable>
              <Text
                style={{
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.15)',
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  marginTop: 12,
                }}
              >
                updated {portraitLabel}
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

        {/* Portrait history */}
        {history.length > 0 && (
          <View style={{ marginBottom: 32 }}>
            <Text style={{ paddingHorizontal: 24, marginBottom: 8, fontSize: 11,
              fontFamily: FONTS.serif, fontStyle: 'italic',
              color: 'rgba(255,255,255,0.15)' }}>
              previous
            </Text>
            {history.map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && <Hairline />}
                <PortraitHistoryEntry item={item} />
              </React.Fragment>
            ))}
          </View>
        )}

        {/* Section rows */}
        <SectionRow
          label="memories"
          onPress={() => router.push('/(tabs)/memories' as any)}
        />
        <Hairline />
        <SectionRow
          label="patterns"
          onPress={() => router.push('/(tabs)/patterns' as any)}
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
      {/* Off-screen share card — captured by react-native-view-shot on long-press */}
      {portrait && (
        <View
          ref={shareCardRef}
          collapsable={false}
          style={{
            position: 'absolute',
            left: -9999,
            width: 1080,
            height: 1080,
            backgroundColor: '#0A0A0A',
            padding: 48,
          }}
        >
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 20,
                lineHeight: 20 * 1.8,
                color: 'rgba(255,255,255,0.88)',
                textAlign: 'center',
              }}
            >
              {portrait.portrait}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12,
              color: 'rgba(255,255,255,0.3)',
              fontFamily: FONTS.serif,
              textAlign: 'center',
            }}
          >
            Anima
          </Text>
        </View>
      )}
    </Animated.View>
  );
}
