import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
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
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { COLORS, FONTS } from '../constants/design';
import { api } from '../services/api';

// ─── StreamText ────────────────────────────────────────────────────────────────
// Reveals characters one at a time. Calls onComplete when the last letter lands.

function StreamText({
  text,
  letterDelay = 120,
  startDelay = 0,
  style,
  onComplete,
}: {
  text: string;
  letterDelay?: number;
  startDelay?: number;
  style?: any;
  onComplete?: () => void;
}) {
  const [count, setCount] = useState(0);

  // Always keep onComplete ref current so stale closures can't fire wrong step
  const cbRef = useRef(onComplete);
  cbRef.current = onComplete;

  useEffect(() => {
    setCount(0);
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const timeoutId = setTimeout(() => {
      let n = 0;
      intervalId = setInterval(() => {
        n += 1;
        setCount(n);
        if (n >= text.length) {
          clearInterval(intervalId!);
          intervalId = null;
          cbRef.current?.();
        }
      }, letterDelay);
    }, startDelay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [text, letterDelay, startDelay]);

  return <Animated.Text style={style}>{text.slice(0, count)}</Animated.Text>;
}

// ─── FadeView ──────────────────────────────────────────────────────────────────
// Fades in its children. Optional translateY for subtle lift.

function FadeView({
  children,
  delay = 0,
  duration = 400,
  fromY = 0,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  fromY?: number;
}) {
  const opacity = useSharedValue(0);
  const ty = useSharedValue(fromY);

  useEffect(() => {
    const t = setTimeout(() => {
      opacity.value = withTiming(1, { duration, easing: Easing.out(Easing.quad) });
      if (fromY !== 0) {
        ty.value = withTiming(0, { duration: duration + 100, easing: Easing.out(Easing.quad) });
      }
    }, delay);
    return () => clearTimeout(t);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: ty.value }],
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
}

// ─── Onboarding ────────────────────────────────────────────────────────────────

type Step = 0 | 1 | 2 | 3 | 4 | 5;

// Step 0 sub-phases: which lines have appeared
// 0 = black screen, 1 = "hi.", 2 = "i'm anima.", 3 = "i listen…", 4 = "this is just…"

const QUESTIONS: Record<number, string> = {
  1: "what's your name?",
  2: "what's something you're carrying around with you lately?",
  3: "who's someone you keep thinking about these days?",
  4: "what do you want more of in your life?",
};

// Response after each answer. step 1 gets the user's name injected.
const RESPONSE = (step: number, value: string): string => {
  if (step === 1) return `nice to meet you, ${value}.`;
  if (step === 2) return "i'll hold onto that.";
  if (step === 3) return 'got it.';
  return 'that matters.';
};

// Delay (ms) before the NEXT phase appears after phase N finishes streaming
// Index = phase that just completed. Index 0 unused.
const PHASE_DELAYS = [0, 1200, 1500, 2000, 1500];

export default function OnboardingScreen() {
  const [step, setStep]               = useState<Step>(0);
  const [phase0, setPhase0]           = useState(0);     // step-0 sub-phase

  // Steps 1-4 local UI state
  const [showInput, setShowInput]       = useState(false);
  const [inputValue, setInputValue]     = useState('');
  const [showResponse, setShowResponse] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [submitted, setSubmitted]       = useState(false);

  // Persist seed data across the step transitions (refs avoid stale closures)
  const nameRef  = useRef('');
  const seed1Ref = useRef('');
  const seed2Ref = useRef('');
  const seed3Ref = useRef('');

  // Step 5 send-off state
  const [sendoff0, setSendoff0] = useState(false);
  const [sendoff1, setSendoff1] = useState(false);
  const [sendoff2, setSendoff2] = useState(false);
  const [showBegin, setShowBegin] = useState(false);

  // Animated values
  const contentOpacity = useSharedValue(1);
  const beginOpacity   = useSharedValue(0);

  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value }));
  const beginStyle   = useAnimatedStyle(() => ({ opacity: beginOpacity.value }));

  // Stable ref to current step — lets callbacks avoid stale closure deps
  const stepRef = useRef<Step>(step);
  stepRef.current = step;

  const inputRef = useRef<TextInput>(null);

  // ── Step transition ───────────────────────────────────────────────────────────
  // Fade out → apply new step → fade in

  const applyStep = useCallback(
    (nextStep: Step) => {
      // Reset per-step input state
      setShowInput(false);
      setInputValue('');
      setShowResponse(false);
      setResponseText('');
      setSubmitted(false);
      setStep(nextStep);
      // Give React one tick to settle before fading in
      setTimeout(() => {
        contentOpacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) });
      }, 16);
    },
    [contentOpacity],
  );

  const transitionTo = useCallback(
    (nextStep: Step) => {
      contentOpacity.value = withTiming(
        0,
        { duration: 400, easing: Easing.out(Easing.quad) },
        (done) => {
          if (done) runOnJS(applyStep)(nextStep);
        },
      );
    },
    [contentOpacity, applyStep],
  );

  // ── Step 0: Arrival ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (step !== 0) return;
    setPhase0(0);
    const t = setTimeout(() => setPhase0(1), 800);
    return () => clearTimeout(t);
  }, [step]);

  // Called when each phase line finishes streaming.
  // currentPhase is the phase that just completed (1-4).
  const onPhaseComplete = useCallback(
    (currentPhase: number) => {
      const delay = PHASE_DELAYS[currentPhase] ?? 1200;
      setTimeout(() => {
        const next = currentPhase + 1;
        if (next <= 4) {
          setPhase0(next);
        } else {
          transitionTo(1);
        }
      }, delay);
    },
    [transitionTo],
  );

  // ── Steps 1-4: Question + input + response ────────────────────────────────────

  // Show input 800ms after the question appears
  useEffect(() => {
    if (step < 1 || step > 4) return;
    const t = setTimeout(() => setShowInput(true), 800);
    return () => clearTimeout(t);
  }, [step]);

  // Auto-focus when input becomes visible
  useEffect(() => {
    if (!showInput) return;
    const t = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(t);
  }, [showInput]);

  const handleSubmit = useCallback(() => {
    const trimmed = inputValue.trim();
    if (submitted || !trimmed) return;

    const s = stepRef.current;
    setSubmitted(true);
    setShowInput(false);

    // Persist the value
    if (s === 1) nameRef.current  = trimmed;
    if (s === 2) seed1Ref.current = trimmed;
    if (s === 3) seed2Ref.current = trimmed;
    if (s === 4) seed3Ref.current = trimmed;

    const response = RESPONSE(s, trimmed);

    // Small pause, then stream the response
    setTimeout(() => {
      setResponseText(response);
      setShowResponse(true);
    }, 300);
  }, [submitted, inputValue]);

  // Called when Anima's response finishes streaming
  const onResponseComplete = useCallback(() => {
    const DELAYS: Record<number, number> = { 1: 1500, 2: 1200, 3: 1000, 4: 1200 };
    const s = stepRef.current;
    const delay = DELAYS[s] ?? 1200;
    setTimeout(() => transitionTo((s + 1) as Step), delay);
  }, [transitionTo]);

  // ── Step 5: Send-off ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (step !== 5) return;
    // Reset send-off state when we enter this step
    setSendoff0(false);
    setSendoff1(false);
    setSendoff2(false);
    setShowBegin(false);
    beginOpacity.value = 0;

    const t = setTimeout(() => setSendoff0(true), 200);
    return () => clearTimeout(t);
  }, [step, beginOpacity]);

  const onSendoff0Done = useCallback(() => {
    setTimeout(() => setSendoff1(true), 1000);
  }, []);

  const onSendoff1Done = useCallback(() => {
    setTimeout(() => setSendoff2(true), 1000);
  }, []);

  const onSendoff2Done = useCallback(() => {
    setTimeout(() => {
      setShowBegin(true);
      beginOpacity.value = withTiming(1, { duration: 600 });
    }, 2000);
  }, [beginOpacity]);

  // ── Begin ─────────────────────────────────────────────────────────────────────

  const handleBegin = useCallback(async () => {
    // Mark onboarding done first so even if API fails the user gets in
    await SecureStore.setItemAsync('onboarding_complete', 'true');

    try {
      await api.profile.seed({
        name:   nameRef.current,
        seed_1: seed1Ref.current,
        seed_2: seed2Ref.current,
        seed_3: seed3Ref.current,
      });
    } catch {
      // Save locally; retry can be implemented on first app load
      try {
        await SecureStore.setItemAsync('pending_seed', JSON.stringify({
          name:   nameRef.current,
          seed_1: seed1Ref.current,
          seed_2: seed2Ref.current,
          seed_3: seed3Ref.current,
        }));
      } catch {}
    }

    router.replace('/(tabs)');
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <Animated.View style={[styles.stage, contentStyle]}>

        {/* ────────────────────────────────────────────────────────────────────
            STEP 0 — ARRIVAL
            Lines accumulate one at a time; each stays visible as the next appears.
        ──────────────────────────────────────────────────────────────────── */}
        {step === 0 && (
          <View style={styles.lines}>
            {phase0 >= 1 && (
              <StreamText
                text="hi."
                letterDelay={120}
                style={styles.arrival}
                onComplete={() => onPhaseComplete(1)}
              />
            )}
            {phase0 >= 2 && (
              <StreamText
                text="i'm anima."
                letterDelay={100}
                style={styles.arrival}
                onComplete={() => onPhaseComplete(2)}
              />
            )}
            {phase0 >= 3 && (
              <StreamText
                text="i listen. i remember. i reflect."
                letterDelay={70}
                style={styles.arrival}
                onComplete={() => onPhaseComplete(3)}
              />
            )}
            {phase0 >= 4 && (
              <StreamText
                text="this is just for you."
                letterDelay={80}
                style={styles.arrivalSmall}
                onComplete={() => onPhaseComplete(4)}
              />
            )}
          </View>
        )}

        {/* ────────────────────────────────────────────────────────────────────
            STEPS 1-4 — QUESTION → INPUT → ANIMA RESPONSE
        ──────────────────────────────────────────────────────────────────── */}
        {step >= 1 && step <= 4 && (
          <View style={styles.questionStage}>

            {!showResponse ? (
              <>
                <StreamText
                  key={`q-${step}`}
                  text={QUESTIONS[step]!}
                  letterDelay={55}
                  style={styles.question}
                />
                {showInput && (
                  <FadeView delay={0} fromY={8}>
                    <TextInput
                      ref={inputRef}
                      value={inputValue}
                      onChangeText={setInputValue}
                      onSubmitEditing={handleSubmit}
                      returnKeyType="done"
                      style={styles.input}
                      placeholderTextColor="rgba(255,255,255,0.18)"
                      selectionColor={COLORS.primary}
                      autoCorrect={false}
                      autoCapitalize={step === 1 ? 'words' : 'sentences'}
                      multiline={false}
                    />
                  </FadeView>
                )}
              </>
            ) : (
              <StreamText
                key={`r-${step}`}
                text={responseText}
                letterDelay={80}
                style={styles.animaResponse}
                onComplete={onResponseComplete}
              />
            )}

          </View>
        )}

        {/* ────────────────────────────────────────────────────────────────────
            STEP 5 — SEND-OFF + BEGIN BUTTON
        ──────────────────────────────────────────────────────────────────── */}
        {step === 5 && (
          <View style={styles.lines}>

            {sendoff0 && (
              <StreamText
                text="i'll remember everything you share."
                letterDelay={60}
                style={styles.sendoff}
                onComplete={onSendoff0Done}
              />
            )}

            {sendoff1 && (
              <StreamText
                text="you can always start by just talking."
                letterDelay={60}
                style={styles.sendoff}
                onComplete={onSendoff1Done}
              />
            )}

            {sendoff2 && (
              <StreamText
                text="i'm here."
                letterDelay={80}
                style={styles.sendoff}
                onComplete={onSendoff2Done}
              />
            )}

            {showBegin && (
              <Animated.View style={[styles.beginWrap, beginStyle]}>
                <Pressable onPress={handleBegin} style={styles.beginBtn}>
                  <Animated.Text style={styles.begin}>begin</Animated.Text>
                </Pressable>
              </Animated.View>
            )}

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
    backgroundColor: '#080808',
  },
  // Full-screen centered stage — holds all step content
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  // Step 0 and Step 5: stacked lines with breathing room
  lines: {
    alignItems: 'center',
    gap: 20,
  },
  // Steps 1-4: question + input stacked
  questionStage: {
    alignItems: 'center',
    width: '100%',
  },

  // ── Text variants ────────────────────────────────────────────────────────
  arrival: {
    fontFamily: FONTS.serif,
    fontSize: 22,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 22 * 1.6,
  },
  arrivalSmall: {
    fontFamily: FONTS.serif,
    fontSize: 16,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 16 * 1.6,
    marginTop: 8,
  },
  question: {
    fontFamily: FONTS.serif,
    fontSize: 20,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 20 * 1.7,
    marginBottom: 40,
  },
  input: {
    fontFamily: FONTS.serif,
    fontSize: 20,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    paddingVertical: 8,
    minWidth: 200,
    maxWidth: 300,
  },
  animaResponse: {
    fontFamily: FONTS.serif,
    fontSize: 18,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 18 * 1.75,
  },
  sendoff: {
    fontFamily: FONTS.serif,
    fontSize: 18,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: 18 * 1.75,
  },
  beginWrap: {
    marginTop: 48,
  },
  beginBtn: {
    paddingVertical: 20,
    paddingHorizontal: 32,
  },
  begin: {
    fontFamily: FONTS.serif,
    fontSize: 18,
    fontStyle: 'italic',
    color: COLORS.primary,
    textAlign: 'center',
  },
});
