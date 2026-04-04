import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { COLORS, FONTS } from '../constants/design';
import { api } from '../services/api';

const QUESTIONS = [
  "What's a decision you've made recently that you're still second-guessing?",
  "What's something you've been putting off that you know you need to do?",
  "What do you wish someone noticed about you that they never mention?",
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(0);
  const [textValue, setTextValue] = useState('');

  // Answers persisted in refs so save logic never reads stale state
  const answer0 = useRef('');
  const answer1 = useRef('');
  const answer2 = useRef('');

  const inputRef = useRef<TextInput>(null);

  // ── Fade transition ──────────────────────────────────────────────────────────
  const contentOpacity = useSharedValue(0);
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value }));

  // Fade in whenever step changes (including initial mount)
  useEffect(() => {
    contentOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) });
  }, [step]);

  // Auto-focus after fade-in settles
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 550);
    return () => clearTimeout(t);
  }, [step]);

  const applyNextStep = useCallback((next: number) => {
    setTextValue('');
    setStep(next);
    // opacity animates up in the step useEffect above
  }, []);

  const fadeToStep = useCallback((next: number) => {
    contentOpacity.value = withTiming(
      0,
      { duration: 350, easing: Easing.in(Easing.quad) },
      (done) => { if (done) runOnJS(applyNextStep)(next); },
    );
  }, [contentOpacity, applyNextStep]);

  // ── Continue handler ─────────────────────────────────────────────────────────
  const handleContinue = useCallback(() => {
    const trimmed = textValue.trim();
    if (!trimmed) return;

    if (step === 0) { answer0.current = trimmed; fadeToStep(1); }
    else if (step === 1) { answer1.current = trimmed; fadeToStep(2); }
    else if (step === 2) { answer2.current = trimmed; handleSave(trimmed); }
  }, [textValue, step, fadeToStep, handleSave]);

  // ── Save + navigate (wired in Screen 3 step) ────────────────────────────────
  const handleSave = useCallback(async (thirdAnswer: string) => {
    await SecureStore.setItemAsync('onboarding_complete', 'true');
    try {
      await Promise.all([
        api.memories.save({ content: answer0.current }),
        api.memories.save({ content: answer1.current }),
        api.memories.save({ content: thirdAnswer }),
      ]);
    } catch { /* non-blocking — user is in regardless */ }
    router.replace('/(tabs)');
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <Animated.View style={[styles.stage, contentStyle]}>

        {/* ── SCREEN 1 ─────────────────────────────────────────────────────── */}
        {step === 0 && (
          <View style={styles.screen}>
            <Text style={styles.question}>{QUESTIONS[0]}</Text>

            <TextInput
              ref={inputRef}
              value={textValue}
              onChangeText={setTextValue}
              multiline
              style={styles.input}
              placeholderTextColor="rgba(255,255,255,0.18)"
              selectionColor={COLORS.primary}
              autoCapitalize="sentences"
              autoCorrect
            />

            <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
              <Pressable onPress={handleContinue} hitSlop={12}>
                <Text style={[styles.continueBtn, !textValue.trim() && styles.continueBtnDisabled]}>
                  Continue
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* ── SCREEN 2 ─────────────────────────────────────────────────────── */}
        {step === 1 && (
          <View style={styles.screen}>
            <Text style={styles.question}>{QUESTIONS[1]}</Text>

            <TextInput
              ref={inputRef}
              value={textValue}
              onChangeText={setTextValue}
              multiline
              style={styles.input}
              placeholderTextColor="rgba(255,255,255,0.18)"
              selectionColor={COLORS.primary}
              autoCapitalize="sentences"
              autoCorrect
            />

            <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
              <Pressable onPress={handleContinue} hitSlop={12}>
                <Text style={[styles.continueBtn, !textValue.trim() && styles.continueBtnDisabled]}>
                  Continue
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* ── SCREEN 3 ─────────────────────────────────────────────────────── */}
        {step === 2 && (
          <View style={styles.screen}>
            <Text style={styles.question}>{QUESTIONS[2]}</Text>

            <TextInput
              ref={inputRef}
              value={textValue}
              onChangeText={setTextValue}
              multiline
              style={styles.input}
              placeholderTextColor="rgba(255,255,255,0.18)"
              selectionColor={COLORS.primary}
              autoCapitalize="sentences"
              autoCorrect
            />

            <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
              <Pressable onPress={handleContinue} hitSlop={12}>
                <Text style={[styles.continueBtn, !textValue.trim() && styles.continueBtnDisabled]}>
                  Continue
                </Text>
              </Pressable>
            </View>
          </View>
        )}

      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  stage: {
    flex: 1,
  },
  screen: {
    flex: 1,
    paddingHorizontal: 36,
    paddingTop: 80,
  },
  question: {
    fontFamily: FONTS.serif,
    fontSize: 22,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 22 * 1.65,
    marginBottom: 48,
  },
  input: {
    fontFamily: FONTS.serif,
    fontSize: 17,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 17 * 1.7,
    minHeight: 48,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  continueBtn: {
    fontFamily: FONTS.serif,
    fontStyle: 'italic',
    fontSize: 18,
    color: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  continueBtnDisabled: {
    opacity: 0.3,
  },
});
