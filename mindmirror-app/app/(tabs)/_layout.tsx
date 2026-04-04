import React, { useEffect, useCallback, useRef, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Tabs, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  withTiming,
  withSpring,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { COLORS, FONTS } from '../../constants/design';
import { OpeningObservationScreen } from '../../components/opening/OpeningObservationScreen';

// ─── Tab-switch context ───────────────────────────────────────────────────────

export const TabSwitchCtx = React.createContext(0);

export function useFadeOnSwitch() {
  const switchId = React.useContext(TabSwitchCtx);
  const prevId = useRef(switchId);
  const opacity = useSharedValue(1);

  useFocusEffect(
    useCallback(() => {
      if (prevId.current !== switchId) {
        prevId.current = switchId;
        opacity.value = 0;
        opacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
      }
    }, [switchId]),
  );

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

// ─── Press spring config ──────────────────────────────────────────────────────

const PRESS_SPRING = { damping: 18, stiffness: 350 };

// ─── Icon: PAST ──────────────────────────────────────────────────────────────

function PastIcon({ isActive }: { isActive: boolean }) {
  const opacity = useSharedValue(isActive ? 1 : 0);

  useEffect(() => {
    opacity.value = withTiming(isActive ? 1 : 0, { duration: 200 });
  }, [isActive]);

  const activeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={{ width: 20, height: 2, borderRadius: 1 }}>
      {/* Inactive layer */}
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.35)' },
        ]}
      />
      {/* Active layer */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.95)' },
          activeStyle,
        ]}
      />
    </View>
  );
}

// ─── Icon: NOW ───────────────────────────────────────────────────────────────

function NowIcon({ isActive }: { isActive: boolean }) {
  const fillOpacity   = useSharedValue(isActive ? 1 : 0);
  const borderOpacity = useSharedValue(isActive ? 0 : 1);

  useEffect(() => {
    fillOpacity.value   = withTiming(isActive ? 1 : 0, { duration: 200 });
    borderOpacity.value = withTiming(isActive ? 0 : 1, { duration: 200 });
  }, [isActive]);

  const fillStyle   = useAnimatedStyle(() => ({ opacity: fillOpacity.value }));
  const borderStyle = useAnimatedStyle(() => ({ opacity: borderOpacity.value }));

  return (
    <View style={{ width: 22, height: 22 }}>
      {/* Inactive: outline circle */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          {
            borderRadius: 11,
            borderWidth: 1.5,
            borderColor: 'rgba(255,255,255,0.35)',
          },
          borderStyle,
        ]}
      />
      {/* Active: filled red circle */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          { borderRadius: 11, backgroundColor: COLORS.primary },
          fillStyle,
        ]}
      />
    </View>
  );
}

// ─── Icon: YOU ───────────────────────────────────────────────────────────────

function YouIcon({ isActive }: { isActive: boolean }) {
  const scale = useSharedValue(isActive ? 1.6 : 1);

  useEffect(() => {
    scale.value = withSpring(isActive ? 1.6 : 1, PRESS_SPRING);
  }, [isActive]);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: isActive ? COLORS.primary : 'rgba(255,255,255,0.35)',
        },
        scaleStyle,
      ]}
    />
  );
}

// ─── Tab Button ───────────────────────────────────────────────────────────────

type TabName = 'past' | 'index' | 'you';

const LABELS: Record<TabName, string> = {
  past:  'past',
  index: 'now',
  you:   'you',
};

function TabButton({
  name,
  isActive,
  onPress,
}: {
  name: TabName;
  isActive: boolean;
  onPress: () => void;
}) {
  const scale      = useSharedValue(1);
  const textColor  = useSharedValue(isActive ? 1 : 0);

  useEffect(() => {
    textColor.value = withTiming(isActive ? 1 : 0, { duration: 200 });
  }, [isActive]);

  const zoneStyle  = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const labelStyle = useAnimatedStyle(() => ({
    color: isActive ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)',
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.88, { duration: 80 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, PRESS_SPRING);
  };

  const handlePress = () => {
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View style={[{ alignItems: 'center' }, zoneStyle]}>
        {name === 'past'  && <PastIcon isActive={isActive} />}
        {name === 'index' && <NowIcon  isActive={isActive} />}
        {name === 'you'   && <YouIcon  isActive={isActive} />}
        <Animated.Text
          style={[
            {
              fontSize: 10,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              marginTop: 5,
            },
            labelStyle,
          ]}
        >
          {LABELS[name]}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

// ─── Custom Tab Bar ───────────────────────────────────────────────────────────

function CustomTabBar({
  state,
  navigation,
  onSwitch,
}: BottomTabBarProps & { onSwitch: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: insets.bottom + 16,
        left: 24,
        right: 24,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        flexDirection: 'row',
        overflow: 'hidden',
      }}
    >
      {state.routes
        .map((route, index) => ({ route, index }))
        .filter(({ route }) => ['past', 'index', 'you'].includes(route.name))
        .map(({ route, index }) => {
          const isActive = state.index === index;
          return (
            <TabButton
              key={route.key}
              name={route.name as TabName}
              isActive={isActive}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isActive && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                  onSwitch();
                }
              }}
            />
          );
        })}
    </View>
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function TabLayout() {
  const [switchId, setSwitchId] = useState(0);

  return (
    <TabSwitchCtx.Provider value={switchId}>
      <View style={{ flex: 1 }}>
        <Tabs
          tabBar={(props) => (
            <CustomTabBar
              {...props}
              onSwitch={() => setSwitchId((n) => n + 1)}
            />
          )}
          screenOptions={{ headerShown: false }}
        >
          <Tabs.Screen name="past" />
          <Tabs.Screen name="index" />
          <Tabs.Screen name="you" />
        </Tabs>
        <OpeningObservationScreen />
      </View>
    </TabSwitchCtx.Provider>
  );
}
