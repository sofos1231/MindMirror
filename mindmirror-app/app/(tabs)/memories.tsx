import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  LinearGradient as SvgGrad,
  Stop,
  Rect,
} from 'react-native-svg';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useMemoryStore } from '../../stores/memoryStore';
import { useAuthStore } from '../../stores/authStore';
import { useBiometricStore } from '../../stores/biometricStore';
import type { Memory } from '../../types';
import { ObservationLine } from '../../components/atoms/ObservationLine';

// ─── Seeded RNG ───────────────────────────────────────────────────────────────
function hashStr(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

interface BubblePos {
  x: number;
  y: number;
  rotation: number;
  floatDur: number;
  floatDelay: number;
}

function placeBubbles(
  mems: Memory[],
  seedStr: string,
  containerW: number,
  containerH: number,
): BubblePos[] {
  const rng = lcg(hashStr(seedStr || 'anima'));
  const BUBBLE_H = 38;
  const PAD = 14;
  const placed: Array<{ x: number; y: number; w: number; h: number }> = [];

  return mems.map((mem) => {
    const estW = Math.min(mem.content.length * 7 + 28, containerW - PAD * 2);
    let bx = PAD, by = PAD;
    for (let attempt = 0; attempt < 60; attempt++) {
      bx = PAD + rng() * Math.max(0, containerW - estW - PAD * 2);
      by = PAD + rng() * Math.max(0, containerH - BUBBLE_H - PAD * 2);
      const ok = !placed.some(
        (p) =>
          bx < p.x + p.w + 10 &&
          bx + estW > p.x - 10 &&
          by < p.y + p.h + 10 &&
          by + BUBBLE_H > p.y - 10,
      );
      if (ok) break;
    }
    placed.push({ x: bx, y: by, w: estW, h: BUBBLE_H });
    return {
      x: bx,
      y: by,
      rotation: (rng() - 0.5) * 4,
      floatDur: 2000 + rng() * 800,
      floatDelay: rng() * 1500,
    };
  });
}

// ─── Bubble component ─────────────────────────────────────────────────────────
interface BubblePillProps {
  memory: Memory;
  pos: BubblePos;
  isNewest: boolean;
  onDelete: () => void;
}

function BubblePill({ memory, pos, isNewest, onDelete }: BubblePillProps) {
  const floatY   = useSharedValue(0);
  const tapScale = useSharedValue(1);
  const shakeX   = useSharedValue(0);
  const delScale = useSharedValue(1);
  const delOpacity = useSharedValue(1);
  const stampOpacity = useSharedValue(0);
  const xBtnScale = useSharedValue(0);

  const [showTimestamp, setShowTimestamp] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const rot = pos.rotation;

  useEffect(() => {
    const t = setTimeout(() => {
      floatY.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: pos.floatDur / 2 }),
          withTiming(0, { duration: pos.floatDur / 2 }),
        ),
        -1,
        false,
      );
    }, pos.floatDelay);
    return () => clearTimeout(t);
  }, []);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.value },
      { translateX: shakeX.value },
      { scale: tapScale.value * delScale.value },
      { rotate: `${rot}deg` },
    ],
    opacity: delOpacity.value,
  }));

  const stampStyle = useAnimatedStyle(() => ({ opacity: stampOpacity.value }));
  const xStyle = useAnimatedStyle(() => ({
    transform: [{ scale: xBtnScale.value }],
  }));

  const weeksAgoCount = Math.max(
    1,
    Math.floor((Date.now() - new Date(memory.created_at).getTime()) / (1000 * 60 * 60 * 24 * 7)),
  );

  const handleTap = () => {
    tapScale.value = withSpring(1.08, SPRINGS.bouncy, () => {
      tapScale.value = withSpring(1, SPRINGS.default);
    });
    setShowTimestamp(true);
    stampOpacity.value = withTiming(1, { duration: 300 });
  };

  const handleLongPress = () => {
    shakeX.value = withSequence(
      withTiming(-4, { duration: 60 }),
      withTiming(4, { duration: 60 }),
      withTiming(-4, { duration: 60 }),
      withTiming(4, { duration: 60 }),
      withTiming(0, { duration: 60 }),
    );
    setShowDelete(true);
    xBtnScale.value = withSpring(1, SPRINGS.bouncy);
  };

  const handleDelete = () => {
    delScale.value = withTiming(0, { duration: 200 });
    delOpacity.value = withTiming(0, { duration: 200 }, () => {
      runOnJS(onDelete)();
    });
  };

  return (
    <Pressable
      style={{ position: 'absolute', left: pos.x, top: pos.y }}
      onPress={handleTap}
      onLongPress={handleLongPress}
      delayLongPress={500}
    >
      <Animated.View style={bubbleStyle}>
        <View
          style={[
            styles.pill,
            isNewest && styles.pillNewest,
          ]}
        >
          <Text style={styles.pillText}>
            {memory.content.toLowerCase()}
          </Text>
        </View>

        {showTimestamp && (
          <Animated.Text style={[styles.timestamp, stampStyle]}>
            remembered {weeksAgoCount} {weeksAgoCount === 1 ? 'week' : 'weeks'} ago
          </Animated.Text>
        )}

        {showDelete && (
          <Animated.View style={[styles.xButton, xStyle]}>
            <Pressable onPress={handleDelete} hitSlop={12}>
              <Text style={styles.xText}>×</Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function MemoriesScreen() {
  const insets = useSafeAreaInsets();
  const { memories, fetchMemories, deleteMemory } = useMemoryStore();
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const { enabled: biometricEnabled, authenticate } = useBiometricStore();

  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [local, setLocal] = useState<Memory[]>([]);
  // Memories are hidden until biometric auth passes (if enabled)
  const [memUnlocked, setMemUnlocked] = useState(!biometricEnabled);

  useEffect(() => { fetchMemories(); }, []);
  useEffect(() => { setLocal(memories); }, [memories]);

  // Each time this screen mounts, require fresh auth if biometric is enabled
  useEffect(() => {
    if (!biometricEnabled) {
      setMemUnlocked(true);
      return;
    }
    setMemUnlocked(false);
    authenticate().then((ok) => {
      if (ok) setMemUnlocked(true);
    });
  }, [biometricEnabled]);

  const positions = useMemo(() => {
    if (!containerSize.w || !containerSize.h || !local.length) return [];
    return placeBubbles(local, userId, containerSize.w, containerSize.h);
  }, [local, userId, containerSize]);

  const newestIds = useMemo(
    () =>
      [...local]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 3)
        .map((m) => m.id),
    [local],
  );

  const HEADER_H = insets.top + 16 + 20 + 4 + 20 + 16; // estimate solid header height

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.void }}>
      {/* Bubble scatter — full screen.
          Hidden behind biometric auth when Face ID is enabled — each visit requires fresh auth. */}
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setContainerSize({ w: width, h: height });
        }}
      >
        {memUnlocked && containerSize.w > 0 &&
          local.map((mem, i) =>
            positions[i] ? (
              <BubblePill
                key={mem.id}
                memory={mem}
                pos={positions[i]}
                isNewest={newestIds.includes(mem.id)}
                onDelete={() => {
                  setLocal((prev) => prev.filter((m) => m.id !== mem.id));
                  deleteMemory(mem.id);
                }}
              />
            ) : null,
          )}
        {/* Auth pending overlay */}
        {!memUnlocked && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 15,
                color: 'rgba(255,255,255,0.25)',
                textAlign: 'center',
              }}
            >
              authenticate to view memories
            </Text>
          </View>
        )}
      </View>

      {/* Fixed header overlay (non-interactive) */}
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5 }}
        pointerEvents="none"
      >
        <View
          style={{
            backgroundColor: '#080808',
            paddingTop: insets.top + 16,
            paddingBottom: 16,
            alignItems: 'center',
          }}
        >
          <Text style={styles.headerTitle}>anima</Text>
          <Text style={styles.headerSub}>
            knows {local.length} {local.length === 1 ? 'thing' : 'things'} about you
          </Text>
        </View>
        <Svg width="100%" height="60" style={{ display: 'flex' }}>
          <Defs>
            <SvgGrad id="hg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#080808" stopOpacity="1" />
              <Stop offset="1" stopColor="#080808" stopOpacity="0" />
            </SvgGrad>
          </Defs>
          <Rect x="0" y="0" width="100%" height="60" fill="url(#hg)" />
        </Svg>
      </View>

      <ObservationLine />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pillNewest: {
    borderColor: 'rgba(255,45,85,0.4)',
    shadowColor: '#FF2D55',
    shadowRadius: 8,
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 0 },
  },
  pillText: {
    fontFamily: FONTS.serif,
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
  },
  timestamp: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.25)',
    fontFamily: FONTS.sans,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 6,
  },
  xButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF2D55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  xText: {
    fontSize: 10,
    color: '#fff',
    lineHeight: 14,
    includeFontPadding: false,
  },
  headerTitle: {
    fontSize: 14,
    letterSpacing: 3,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: FONTS.sans,
    textTransform: 'uppercase',
  },
  headerSub: {
    fontSize: 12,
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.18)',
    marginTop: 4,
  },
});
