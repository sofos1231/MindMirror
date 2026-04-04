import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  Pressable,
  ScrollView,
  Alert,
  Share,
  Platform,
  StyleSheet,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import * as SecureStore from 'expo-secure-store';
import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useAuthStore } from '../../stores/authStore';

// Modal screen — ObservationLine intentionally omitted
import { usePreferencesStore } from '../../stores/preferencesStore';
import { useObservationStore } from '../../stores/observationStore';
import { useBiometricStore } from '../../stores/biometricStore';
import { useLanguageStore } from '../../stores/languageStore';
import { api } from '../../services/api';

type Tone = 'gentle' | 'direct' | 'no_bs';

// ─── Row components ───────────────────────────────────────────────────────────
function Hairline() {
  return <View style={{ height: 0.5, backgroundColor: 'rgba(255,255,255,0.06)' }} />;
}

interface RowProps {
  label: string;
  right?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
}

function Row({ label, right, onPress, destructive }: RowProps) {
  const scale = useSharedValue(1);
  const op = useSharedValue(1);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: op.value,
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { scale.value = withTiming(0.99); op.value = withTiming(0.5); }}
      onPressOut={() => { scale.value = withSpring(1, SPRINGS.default); op.value = withSpring(1, SPRINGS.default); }}
      disabled={!onPress}
    >
      <Animated.View style={[styles.row, style]}>
        <Text style={[styles.rowLabel, destructive && { color: COLORS.primary }]}>
          {label}
        </Text>
        {right && <View style={{ flexShrink: 0 }}>{right}</View>}
      </Animated.View>
    </Pressable>
  );
}

// ─── Tone selector ─────────────────────────────────────────────────────────────
const TONES: Array<{ value: Tone; label: string }> = [
  { value: 'gentle', label: 'gentle' },
  { value: 'direct', label: 'direct' },
  { value: 'no_bs', label: 'no bs' },
];

interface ToneSelectorProps {
  value: Tone;
  onChange: (t: Tone) => void;
}

function ToneSelector({ value, onChange }: ToneSelectorProps) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {TONES.map((t) => (
        <Pressable
          key={t.value}
          onPress={() => onChange(t.value)}
          style={[
            styles.toneChip,
            value === t.value && styles.toneChipActive,
          ]}
        >
          <Text
            style={[
              styles.toneChipText,
              value === t.value && { color: COLORS.primary },
            ]}
          >
            {t.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Language selector ────────────────────────────────────────────────────────
const LANGUAGES = [
  { value: 'en', label: 'english' },
  { value: 'he', label: 'עברית' },
];

interface LanguageSelectorProps {
  value: string;
  onChange: (lang: string) => void;
}

function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {LANGUAGES.map((l) => (
        <Pressable
          key={l.value}
          onPress={() => onChange(l.value)}
          style={[
            styles.toneChip,
            value === l.value && styles.toneChipActive,
          ]}
        >
          <Text
            style={[
              styles.toneChipText,
              value === l.value && { color: COLORS.primary },
            ]}
          >
            {l.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Hold-to-confirm button ───────────────────────────────────────────────────
interface HoldButtonProps {
  label: string;
  onConfirm: () => void;
}

function HoldButton({ label, onConfirm }: HoldButtonProps) {
  const progress = useSharedValue(0);
  const [holding, setHolding] = useState(false);
  const holdRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%` as any,
  }));

  const startHold = () => {
    setHolding(true);
    progress.value = withTiming(1, { duration: 2000 });
    holdRef.current = setInterval(() => {}, 100);
    setTimeout(() => {
      onConfirm();
      endHold();
    }, 2000);
  };

  const endHold = () => {
    setHolding(false);
    if (holdRef.current) clearInterval(holdRef.current);
    progress.value = withTiming(0, { duration: 200 });
  };

  return (
    <Pressable
      onPressIn={startHold}
      onPressOut={endHold}
      style={styles.holdButton}
    >
      <Animated.View style={[styles.holdFill, fillStyle]} />
      <Text style={styles.holdLabel}>{label}</Text>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const { tone, loadTone, setTone } = usePreferencesStore();
  const streakDays = useObservationStore((s) => s.streakDays);
  const { enabled: biometricEnabled, setEnabled: setBiometricEnabled } = useBiometricStore();
  const { language, setLanguage } = useLanguageStore();

  const [forgetExpanded, setForgetExpanded] = useState(false);
  const [forgetDays, setForgetDays] = useState<7 | 30 | 90>(7);

  useEffect(() => { loadTone(); }, []);

  const handleBiometricToggle = async (val: boolean) => {
    if (val) {
      // Verify biometrics work before enabling
      const LocalAuth = await import('expo-local-authentication');
      const hasHardware = await LocalAuth.hasHardwareAsync();
      const isEnrolled  = await LocalAuth.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        Alert.alert('Face ID not available', 'Your device does not have biometric authentication set up.');
        return;
      }
    }
    await setBiometricEnabled(val);
  };

  const handleLanguageChange = async (lang: string) => {
    if (lang === language) return;
    await setLanguage(lang);
    Alert.alert(
      'restart required',
      'language changes take full effect after restarting the app.',
    );
  };

  const handleExport = async () => {
    try {
      const data = await api.privacy.export();
      const json = JSON.stringify(data, null, 2);
      const path = `${FileSystem.cacheDirectory}anima-export-${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(path, json, { encoding: FileSystem.EncodingType.UTF8 });
      await Share.share(
        Platform.OS === 'ios' ? { url: path, title: 'Anima export' } : { message: json, title: 'Anima export' },
      );
    } catch {
      Alert.alert('error', 'could not export data.');
    }
  };

  const handleForgetRange = async () => {
    try {
      await api.privacy.forgetRange(forgetDays);
      Alert.alert('done', `the last ${forgetDays} days of conversations have been removed.`);
      setForgetExpanded(false);
    } catch {
      Alert.alert('error', 'could not remove conversations.');
    }
  };

  const handleDeleteAll = async () => {
    try {
      await api.privacy.deleteAll();
      await signOut();
      router.replace('/login' as any);
    } catch {
      Alert.alert('error', 'could not delete data.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login' as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#080808' }}>
      {/* Pull handle */}
      <View
        style={{
          width: 32,
          height: 2,
          backgroundColor: 'rgba(255,255,255,0.12)',
          borderRadius: 1,
          alignSelf: 'center',
          marginTop: insets.top + 16,
          marginBottom: 8,
        }}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile section */}
        <View style={{ paddingTop: 32, paddingHorizontal: 24, paddingBottom: 32 }}>
          <Text style={styles.profileName}>
            {user?.displayName?.toLowerCase() ?? 'you'}
          </Text>
          <Text style={styles.profileStreak}>
            {streakDays} {streakDays === 1 ? 'day' : 'days'} streak
          </Text>
        </View>

        <Hairline />

        {/* Tone */}
        <Row
          label="voice tone"
          right={<ToneSelector value={tone} onChange={setTone} />}
        />
        <Hairline />

        {/* Language */}
        <Row
          label="language"
          right={<LanguageSelector value={language} onChange={handleLanguageChange} />}
        />
        <Hairline />

        {/* Face ID lock */}
        <Row
          label="face id lock"
          right={
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: 'rgba(255,255,255,0.08)', true: 'rgba(255,45,85,0.45)' }}
              thumbColor={biometricEnabled ? COLORS.primary : 'rgba(255,255,255,0.4)'}
              ios_backgroundColor="rgba(255,255,255,0.08)"
            />
          }
        />
        <Hairline />

        {/* Privacy */}
        <Row label="export my data" onPress={handleExport} />
        <Hairline />
        <Row label="forget a period" onPress={() => setForgetExpanded(e => !e)} />
        {forgetExpanded && (
          <View style={{ paddingHorizontal: 24, paddingBottom: 20 }}>
            <Text style={styles.destructiveHint}>
              permanently removes the last N days of conversations
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {([7, 30, 90] as const).map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setForgetDays(d)}
                  style={[styles.toneChip, forgetDays === d && styles.toneChipActive]}
                >
                  <Text style={[styles.toneChipText, forgetDays === d && { color: COLORS.primary }]}>
                    {d} days
                  </Text>
                </Pressable>
              ))}
            </View>
            <HoldButton label={`hold to forget ${forgetDays} days`} onConfirm={handleForgetRange} />
          </View>
        )}
        <Hairline />

        {/* Dev zone */}
        <View style={{ marginTop: 40, paddingHorizontal: 24 }}>
          <Text style={[styles.destructiveHint, { marginBottom: 8 }]}>
            dev tools
          </Text>
          <Row
            label="preview onboarding"
            onPress={async () => {
              await SecureStore.deleteItemAsync('onboarding_complete');
              router.replace('/onboarding' as any);
            }}
          />
        </View>
        <Hairline />

        {/* Destructive zone */}
        <View style={{ marginTop: 32 }}>
          <Row
            label="sign out"
            onPress={handleSignOut}
          />
          <Hairline />
          <View style={{ paddingHorizontal: 24, paddingVertical: 20 }}>
            <Text style={styles.destructiveHint}>
              hold to delete all data — this cannot be undone
            </Text>
            <HoldButton label="delete everything" onConfirm={handleDeleteAll} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 56,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: FONTS.sans,
  },
  toneChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  toneChipActive: {
    borderColor: 'rgba(255,45,85,0.4)',
    backgroundColor: 'rgba(255,45,85,0.08)',
  },
  toneChipText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    fontFamily: FONTS.sans,
  },
  profileName: {
    fontSize: 28,
    fontWeight: '300',
    color: '#fff',
    fontFamily: FONTS.sans,
  },
  profileStreak: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 13,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 6,
  },
  destructiveHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.18)',
    fontFamily: FONTS.sans,
    marginBottom: 12,
  },
  holdButton: {
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: 'rgba(255,45,85,0.3)',
    height: 44,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  holdFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,45,85,0.15)',
  },
  holdLabel: {
    fontSize: 13,
    color: COLORS.primary,
    fontFamily: FONTS.sans,
  },
});
