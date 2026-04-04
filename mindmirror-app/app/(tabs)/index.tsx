import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

import { COLORS, FONTS, SPRINGS } from '../../constants/design';
import { useFadeOnSwitch } from './_layout';
import { useMemoryStore } from '../../stores/memoryStore';
import { useCalendarStore } from '../../stores/calendarStore';
import { useChatStore } from '../../stores/chatStore';
import { useLanguageStore } from '../../stores/languageStore';
import { useObservationStore } from '../../stores/observationStore';
import { api } from '../../services/api';

import { StarField } from '../../components/atoms/StarField';
import { ObservationLine } from '../../components/atoms/ObservationLine';
import { VoiceBars } from '../../components/atoms/VoiceBars';
import { ThinkingPill } from '../../components/atoms/ThinkingPill';

const { height: H } = Dimensions.get('window');

type AppState = 'idle' | 'recording' | 'thinking' | 'responding';

interface Exchange {
  id: string;
  userText?: string;
  text: string;
}

// ─── Inline word node for response animation ──────────────────────────────────
function WordNode({ word, visible }: { word: string; visible: boolean }) {
  const opacity = useSharedValue(0);
  const ty = useSharedValue(-6);

  useEffect(() => {
    if (visible) {
      opacity.value = withSpring(1, { damping: 24, stiffness: 280 });
      ty.value = withSpring(0, { damping: 24, stiffness: 280 });
    }
  }, [visible]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: ty.value }],
  }));

  return (
    <Animated.Text
      style={[
        {
          fontFamily: FONTS.serif,
          fontSize: 20,
          lineHeight: 20 * 1.85,
          color: 'rgba(255,255,255,0.88)',
          marginRight: 4,
        },
        style,
      ]}
    >
      {word}
    </Animated.Text>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function NowScreen() {
  const insets = useSafeAreaInsets();
  const { memories } = useMemoryStore();
  const { pendingCalendarContext, clearPendingContext } = useCalendarStore();
  const { prefillFromObservation, setPrefillFromObservation } = useChatStore();
  const { language, isRTL } = useLanguageStore();
  const pendingTellMore = useObservationStore((s) => s.pendingTellMore);
  const todaySentence   = useObservationStore((s) => s.todaySentence);
  const clearTellMore   = useObservationStore((s) => s.clearTellMore);

  const [appState, setAppState] = useState<AppState>('idle');
  const appStateRef = useRef<AppState>('idle');
  const setStateSync = useCallback((s: AppState) => {
    appStateRef.current = s;
    setAppState(s);
  }, []);

  const [amplitudes, setAmplitudes] = useState<number[]>(new Array(32).fill(0));
  const [currentResponse, setCurrentResponse] = useState('');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [visibleWordCount, setVisibleWordCount] = useState(0);
  const [showInput, setShowInput] = useState(false);
  const [textValue, setTextValue] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedAudioUri, setSavedAudioUri] = useState<string | null>(null);

  const [transcript, setTranscript] = useState('');

  const recordingRef = useRef<Audio.Recording | null>(null);
  const lastUserTextRef = useRef('');
  const wordTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dimTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentResponseRef = useRef('');

  // ── Shared values ──────────────────────────────────────────────────────────
  const speakBreath = useSharedValue(0.15);
  const speakVisible = useSharedValue(1);
  const waveOpacity = useSharedValue(0);
  const waveY = useSharedValue(H / 2);
  const glowVisible = useSharedValue(1);
  const glowScale = useSharedValue(1);
  const lineOpacity = useSharedValue(0);
  const inputY = useSharedValue(80);
  const ghostOpacity = useSharedValue(0);

  // ── Error display ─────────────────────────────────────────────────────────
  // retryable=true: error persists until user acts (no auto-clear timer)
  // retryable=false (default): auto-clears after 6s
  const showError = useCallback((msg: string, retryable = false) => {
    console.log('[ERROR]', msg);
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
    if (errorTimer.current) clearTimeout(errorTimer.current);
    setErrorMsg(msg);
    setStateSync('idle');
    speakVisible.value = withTiming(1, { duration: 400 });
    glowVisible.value = withTiming(1, { duration: 400 });
    glowScale.value = withSpring(1, SPRINGS.default);
    waveOpacity.value = withTiming(0, { duration: 300 });
    if (!retryable) {
      errorTimer.current = setTimeout(() => setErrorMsg(null), 6000);
    }
  }, [setStateSync, speakVisible, glowVisible, glowScale, waveOpacity]);

  const hideGhost = useCallback(() => {
    if (inactivityTimer.current) { clearTimeout(inactivityTimer.current); inactivityTimer.current = null; }
    ghostOpacity.value = 0;
  }, [ghostOpacity]);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) { clearTimeout(inactivityTimer.current); inactivityTimer.current = null; }
    ghostOpacity.value = 0;
    inactivityTimer.current = setTimeout(() => {
      ghostOpacity.value = withTiming(1, { duration: 600 });
    }, 10 * 60 * 1000);
  }, [ghostOpacity]);

  // ── "speak." breathing loop ────────────────────────────────────────────────
  useEffect(() => {
    speakBreath.value = withRepeat(
      withSequence(
        withTiming(0.15, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.28, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, []);

  // ── Recording ─────────────────────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    console.log('[VOICE] startRecording: requesting permissions');
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      console.log('[VOICE] permission result:', granted ? 'GRANTED' : 'DENIED');
      if (!granted) {
        showError('Microphone access required. Allow it in Settings to use voice.');
        return;
      }

      // Cleanup any previous recording before starting a new one
      if (recordingRef.current) {
        console.log('[VOICE] cleaning up previous recording');
        try {
          await recordingRef.current.stopAndUnloadAsync();
        } catch { /* already stopped */ }
        recordingRef.current = null;
      }

      console.log('[VOICE] setting audio mode');
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      console.log('[VOICE] audio mode set — calling createAsync');

      let meteringLogCount = 0;
      const { recording } = await Audio.Recording.createAsync(
        {
          isMeteringEnabled: true,
          android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 16000,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: '.m4a',
            audioQuality: Audio.IOSAudioQuality.HIGH,
            sampleRate: 16000,
            numberOfChannels: 1,
            bitRate: 128000,
            linearPCMBitDepth: 16,
            linearPCMIsBigEndian: false,
            linearPCMIsFloat: false,
          },
          web: {},
        },
        (status) => {
          if (status.isRecording && status.metering !== undefined) {
            const amp = Math.max(0, Math.min(1, (status.metering + 60) / 60));
            meteringLogCount++;
            if (meteringLogCount % 10 === 0) {
              console.log('[VOICE] metering amp:', amp.toFixed(3), 'raw dB:', status.metering);
            }
            setAmplitudes(prev => [...prev.slice(1), amp]);
          }
        },
        50,
      );
      console.log('[VOICE] recording started successfully');
      recordingRef.current = recording;
    } catch (err) {
      console.log('[VOICE] startRecording ERROR:', err);
      showError('something went wrong. tap to try again.');
    }
  }, [showError]);

  // Stop the recording and copy the file to a stable cache path before doing anything else.
  // This ensures the audio survives a transcription failure.
  const stopAndSaveAudio = useCallback(async (): Promise<{ savedUri: string; mimeType: string } | null> => {
    if (!recordingRef.current) {
      console.log('[VOICE] stopAndSaveAudio: waiting for recording to start...');
      await new Promise<void>((resolve) => {
        let waited = 0;
        const interval = setInterval(() => {
          waited += 50;
          if (recordingRef.current || waited >= 2000) {
            clearInterval(interval);
            resolve();
          }
        }, 50);
      });
    }
    const rec = recordingRef.current;
    console.log('[VOICE] stopAndSaveAudio: rec exists?', !!rec, 'Platform:', Platform.OS);
    if (!rec) return null;
    try {
      console.log('[VOICE] calling stopAndUnloadAsync');
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      console.log('[VOICE] expo-av recording URI:', uri);
      recordingRef.current = null;

      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      console.log('[VOICE] audio mode reset');

      if (!uri) {
        console.log('[VOICE] no URI from expo-av — returning null');
        return null;
      }

      if (Platform.OS === 'web') {
        // Web: blob URIs can't be copied with FileSystem — return as-is
        return { savedUri: uri, mimeType: 'audio/webm' };
      }

      // Native: copy to cacheDirectory so the file persists until we explicitly delete it
      const savedUri = `${FileSystem.cacheDirectory}anima_voice_${Date.now()}.m4a`;
      await FileSystem.copyAsync({ from: uri, to: savedUri });
      console.log('[VOICE] audio copied to:', savedUri);
      try {
        const info = await FileSystem.getInfoAsync(savedUri, { size: true });
        if (info.exists) console.log('[VOICE] saved file size:', (info as any).size);
      } catch { /* non-critical */ }
      return { savedUri, mimeType: 'audio/m4a' };
    } catch (err) {
      console.log('[VOICE] stopAndSaveAudio ERROR:', err);
      recordingRef.current = null;
      return null;
    }
  }, []);

  // Read a saved audio file and return the base64 payload ready for transcription.
  const buildAudioPayload = useCallback(async (
    uri: string,
    mimeType: string,
  ): Promise<{ audioBase64: string; mimeType: string } | null> => {
    try {
      if (Platform.OS === 'web') {
        console.log('[VOICE] web — fetching blob URI for payload');
        const res = await fetch(uri);
        const blob = await res.blob();
        console.log('[VOICE] web blob size:', blob.size);
        if (blob.size === 0) return null;
        const reader = new FileReader();
        const audioBase64 = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve((reader.result as string).split(',')[1] ?? '');
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return { audioBase64, mimeType: blob.type || mimeType };
      }

      const audioBase64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' as any });
      console.log('[VOICE] base64 length:', audioBase64.length);
      if (!audioBase64 || audioBase64.length === 0) {
        console.log('[VOICE] base64 is empty — recording captured nothing');
        return null;
      }
      return { audioBase64, mimeType };
    } catch (err) {
      console.log('[VOICE] buildAudioPayload ERROR:', err);
      return null;
    }
  }, []);

  // ── Transitions ───────────────────────────────────────────────────────────
  const goIdle = useCallback(() => {
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
    setStateSync('idle');
    speakVisible.value = withTiming(1, { duration: 400 });
    glowVisible.value = withTiming(1, { duration: 400 });
    glowScale.value = withSpring(1, SPRINGS.default);
    waveOpacity.value = withTiming(0, { duration: 300 });
  }, [setStateSync, speakVisible, glowVisible, glowScale, waveOpacity]);

  const transitionToRecording = useCallback(() => {
    console.log('[VOICE] transitionToRecording called');
    // Discard any pending retry audio — user is starting fresh
    if (savedAudioUri) {
      FileSystem.deleteAsync(savedAudioUri, { idempotent: true }).catch(() => {});
      setSavedAudioUri(null);
    }
    if (errorTimer.current) { clearTimeout(errorTimer.current); errorTimer.current = null; }
    setErrorMsg(null);
    setStateSync('recording');
    setAmplitudes(new Array(32).fill(0));
    speakVisible.value = withTiming(0, { duration: 200 });
    glowScale.value = withSpring(1.4, SPRINGS.bouncy);
    waveY.value = H / 2;
    waveOpacity.value = withTiming(1, { duration: 150 });
    waveY.value = withSpring(0, SPRINGS.default);
    startRecording();
  }, [setStateSync, startRecording, savedAudioUri]);

  const transitionToResponding = useCallback((text: string) => {
    // Guard: if state was reset to idle (e.g. timeout fired), drop this response
    if (appStateRef.current !== 'thinking') {
      console.log('[VOICE] transitionToResponding: ignored — state is', appStateRef.current);
      return;
    }
    console.log('[VOICE] transitionToResponding — text:', text?.slice(0, 80));
    currentResponseRef.current = text;
    setCurrentResponse(text);
    setVisibleWordCount(0);
    lineOpacity.value = 0;
    setStateSync('responding');

    const words = text.split(' ').filter(Boolean);
    let i = 0;
    if (wordTimer.current) clearInterval(wordTimer.current);
    wordTimer.current = setInterval(() => {
      i++;
      setVisibleWordCount(i);
      if (i >= words.length) {
        clearInterval(wordTimer.current!);
        wordTimer.current = null;
        setTimeout(() => {
          lineOpacity.value = withTiming(1, { duration: 600 });
        }, 300);
        dimTimer.current = setTimeout(() => beginDim(), 3000);
      }
    }, 55);
  }, [setStateSync]);

  const beginDim = useCallback(() => {
    if (dimTimer.current) { clearTimeout(dimTimer.current); dimTimer.current = null; }
    const text = currentResponseRef.current;
    const userText = lastUserTextRef.current;
    lastUserTextRef.current = '';
    setTranscript('');
    setExchanges(prev => [...prev, { id: Date.now().toString(), userText: userText || undefined, text }].slice(-2));
    setCurrentResponse('');
    setVisibleWordCount(0);
    lineOpacity.value = 0;
    goIdle();
  }, [goIdle]);

  const transitionToThinking = useCallback(async () => {
    console.log('[VOICE] transitionToThinking called — appState:', appStateRef.current);
    if (appStateRef.current !== 'recording') return;
    resetInactivityTimer();
    setStateSync('thinking');
    setAmplitudes(new Array(24).fill(0));
    waveOpacity.value = withTiming(0, { duration: 400 });
    glowVisible.value = withTiming(0, { duration: 200 });
    glowScale.value = withTiming(0, { duration: 200 });

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      console.log('[VOICE] 30s timeout — no response received');
      showError('taking too long. check your connection and try again.');
    }, 30000);

    // Step 1: stop recording and persist file to cacheDirectory before touching the network
    const saved = await stopAndSaveAudio();
    console.log('[VOICE] saved audio:', saved ? `uri=${saved.savedUri}` : 'null');
    if (!saved) {
      showError('No audio captured. Tap to try again.');
      return;
    }
    setSavedAudioUri(saved.savedUri);

    // Step 2: read file as base64
    const payload = await buildAudioPayload(saved.savedUri, saved.mimeType);
    if (!payload) {
      showError('No audio captured. Tap to try again.');
      setSavedAudioUri(null);
      FileSystem.deleteAsync(saved.savedUri, { idempotent: true }).catch(() => {});
      return;
    }

    try {
      console.log('[VOICE] calling api.voice.session — mimeType:', payload.mimeType, 'base64 len:', payload.audioBase64.length, 'language:', language);
      const result = await api.voice.session({ audioBase64: payload.audioBase64, mimeType: payload.mimeType, language });
      if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
      console.log('[VOICE] session result — transcript:', result.transcript?.slice(0, 80), 'content length:', result.content?.length);
      // Transcription succeeded — clean up the saved file
      setSavedAudioUri(null);
      FileSystem.deleteAsync(saved.savedUri, { idempotent: true }).catch(() => {});
      const t = result.transcript ?? '';
      lastUserTextRef.current = t;
      setTranscript(t);
      console.log('[VOICE] calling transitionToResponding');
      transitionToResponding(result.content);
    } catch (err: any) {
      if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
      console.log('[VOICE] session ERROR:', err);
      // savedAudioUri stays in state — error overlay becomes tappable for retry
      let msg = 'Transcription failed — tap to retry.';
      if (err?.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.message) msg = `${parsed.message} Tap to retry.`;
        } catch {
          if (err.message.length < 120) msg = err.message;
        }
      }
      showError(msg, true);
    }
  }, [setStateSync, stopAndSaveAudio, buildAudioPayload, showError, transitionToResponding, waveOpacity, glowVisible, glowScale, language]);

  // ── Retry transcription using the persisted audio file ────────────────────
  const retryTranscription = useCallback(async () => {
    const uri = savedAudioUri;
    if (!uri) return;
    setErrorMsg(null);
    setStateSync('thinking');
    speakVisible.value = withTiming(0, { duration: 200 });

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      console.log('[VOICE] retry 30s timeout');
      showError('taking too long. check your connection and try again.');
    }, 30000);

    const payload = await buildAudioPayload(uri, 'audio/m4a');
    if (!payload) {
      showError('Audio file unavailable. Recording lost.');
      setSavedAudioUri(null);
      return;
    }

    try {
      console.log('[VOICE] retry api.voice.session — base64 len:', payload.audioBase64.length, 'language:', language);
      const result = await api.voice.session({ audioBase64: payload.audioBase64, mimeType: payload.mimeType, language });
      if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
      setSavedAudioUri(null);
      FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      const t = result.transcript ?? '';
      lastUserTextRef.current = t;
      setTranscript(t);
      transitionToResponding(result.content);
    } catch (err: any) {
      if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
      let msg = 'Transcription failed — tap to retry.';
      if (err?.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.message) msg = `${parsed.message} Tap to retry.`;
        } catch {
          if (err.message.length < 120) msg = err.message;
        }
      }
      showError(msg, true);
      // savedAudioUri stays — error overlay remains tappable
    }
  }, [savedAudioUri, buildAudioPayload, setStateSync, speakVisible, showError, transitionToResponding, language]);

  const handleScreenTap = useCallback(() => {
    if (dimTimer.current) { clearTimeout(dimTimer.current); dimTimer.current = null; }
    if (wordTimer.current) { clearInterval(wordTimer.current); wordTimer.current = null; }
    beginDim();
  }, [beginDim]);

  // ── Text input mode ────────────────────────────────────────────────────────
  const openInput = useCallback(() => {
    hideGhost();
    setShowInput(true);
    inputY.value = withTiming(0, { duration: 300 });
  }, [hideGhost]);

  const closeInput = useCallback(() => {
    setShowInput(false);
    inputY.value = withTiming(80, { duration: 300 });
    setTextValue('');
  }, []);

  // ── Calendar notification: pre-fill chat when app opened from evening notification ──
  useFocusEffect(
    useCallback(() => {
      if (pendingCalendarContext && appStateRef.current === 'idle') {
        // PRIVACY: pendingCalendarContext is a local string derived only from event title.
        // It is NOT sent to the server. It pre-fills the text input so the user can edit
        // or delete it before sending. Nothing is transmitted automatically.
        setTextValue(pendingCalendarContext);
        openInput();
        clearPendingContext();
      }
    }, [pendingCalendarContext, clearPendingContext, openInput]),
  );

  // ── World tab "tell me more" — pre-fill chat from place story panel ──────────
  useFocusEffect(
    useCallback(() => {
      if (prefillFromObservation && appStateRef.current === 'idle') {
        setTextValue(prefillFromObservation);
        openInput();
        setPrefillFromObservation(null);
      }
    }, [prefillFromObservation, setPrefillFromObservation, openInput]),
  );

  // ── Opening observation "tell me more" → auto-send ────────────────────────
  useEffect(() => {
    if (pendingTellMore && todaySentence) {
      sendText(`Tell me more about: "${todaySentence}"`);
      clearTellMore();
    }
  }, [pendingTellMore]);

  const sendText = useCallback(async (text: string) => {
    if (!text.trim()) return;
    resetInactivityTimer();
    lastUserTextRef.current = text.trim();
    closeInput();
    setStateSync('thinking');
    speakVisible.value = withTiming(0, { duration: 200 });

    // 15-second safety timeout — clears when first token arrives
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      console.log('[CHAT] 15s timeout — no tokens received');
      showError('something went wrong. tap to try again.');
    }, 15000);

    let full = '';
    let tokenCount = 0;
    console.log('[CHAT] sending text:', text.slice(0, 80));
    try {
      await api.chat.streamMessage(
        text, undefined, undefined,
        (token) => {
          // Clear timeout on first token
          if (tokenCount === 0) {
            if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
            console.log('[CHAT] first token arrived');
          }
          tokenCount++;
          if (tokenCount % 20 === 0) console.log('[CHAT] tokens received:', tokenCount);
          full += token;
        },
        (_messageId) => {
          console.log('[CHAT] stream done — total tokens:', tokenCount, 'full length:', full.length);
          if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
          transitionToResponding(full);
        },
        (errMsg) => {
          console.log('[CHAT] stream onError:', errMsg);
          showError('something went wrong. tap to try again.');
        },
      );
    } catch (err: any) {
      console.log('[CHAT] streamMessage threw:', err?.message);
      showError('something went wrong. tap to try again.');
    }
  }, [closeInput, setStateSync, speakVisible, transitionToResponding, showError]);

  // ── Swipe up ──────────────────────────────────────────────────────────────
  // NOTE: appStateRef must NOT be read inside the gesture worklet (Reanimated UI thread).
  // Reading a ref inside a worklet freezes the object, silently breaking all future
  // writes to appStateRef.current on the JS thread.
  // Instead, delegate all state checks to JS via runOnJS.
  const handleSwipeUp = useCallback(() => {
    if (appStateRef.current === 'idle') openInput();
  }, [openInput]);

  const swipeGesture = Gesture.Pan().onEnd((e) => {
    if (e.translationY < -60) {
      runOnJS(handleSwipeUp)();
    } else if (e.translationY > 60) {
      runOnJS(closeInput)();
    }
  });

  // ── Animated styles ────────────────────────────────────────────────────────
  const speakStyle = useAnimatedStyle(() => ({
    opacity: speakBreath.value * speakVisible.value,
  }));

  const waveContainerStyle = useAnimatedStyle(() => ({
    opacity: waveOpacity.value,
    transform: [{ translateY: waveY.value }],
  }));

  const responseLineStyle = useAnimatedStyle(() => ({
    opacity: lineOpacity.value,
  }));

  const inputContainerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: inputY.value }],
  }));

  const ghostStyle = useAnimatedStyle(() => ({
    opacity: ghostOpacity.value,
  }));

  const responseWords = currentResponse.split(' ').filter(Boolean);
  const fadeStyle = useFadeOnSwitch();

  return (
    <Animated.View style={[{ flex: 1 }, fadeStyle]}>
    <GestureDetector gesture={swipeGesture}>
      <View style={{ flex: 1, backgroundColor: COLORS.void }}>

        {/* StarField */}
        <StarField count={memories.length} />

        {/* ObservationLine */}
        <ObservationLine />

        {/* Dimmed exchange history */}
        {exchanges.length > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 32,
              paddingTop: insets.top + 56,
              paddingBottom: 100,
            }}
          >
            {exchanges.map((ex, idx) => {
              const alpha = idx === exchanges.length - 1 ? 0.1 : 0.05;
              return (
                <View key={ex.id} style={{ marginBottom: 20, alignItems: 'center' }}>
                  {ex.userText ? (
                    <Text style={{
                      fontFamily: FONTS.serif,
                      fontSize: 13,
                      color: `rgba(255,255,255,${alpha * 0.6})`,
                      textAlign: 'center',
                      marginBottom: 6,
                      fontStyle: 'italic',
                    }}>
                      {ex.userText}
                    </Text>
                  ) : null}
                  <Text style={{
                    fontFamily: FONTS.serif,
                    fontSize: 20,
                    lineHeight: 20 * 1.85,
                    color: `rgba(255,255,255,${alpha})`,
                    textAlign: 'center',
                  }}>
                    {ex.text}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Main pressable layer — only handles responding/thinking taps */}
        <Pressable
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          onPress={() => {
            hideGhost();
            console.log('[VOICE] screen tapped — appState:', appStateRef.current);
            if (appStateRef.current === 'thinking') return;
            if (appStateRef.current === 'idle') openInput();
            if (appStateRef.current === 'responding') handleScreenTap();
          }}
        >
          {/* IDLE */}
          {appState === 'idle' && (
            <Animated.View
              style={[
                { flex: 1, alignItems: 'center', justifyContent: 'center' },
                speakStyle,
              ]}
            >
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 17,
                  color: COLORS.text,
                }}
              >
                speak.
              </Text>
            </Animated.View>
          )}

          {/* RECORDING */}
          {appState === 'recording' && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{
                fontFamily: FONTS.serif,
                fontStyle: 'italic',
                fontSize: 15,
                color: 'rgba(255,255,255,0.3)',
                letterSpacing: 0.5,
              }}>
                listening...
              </Text>
            </View>
          )}

          {/* THINKING */}
          {appState === 'thinking' && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ThinkingPill visible />
            </View>
          )}

          {/* RESPONDING */}
          {appState === 'responding' && (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 32,
              }}
            >
              {transcript ? (
                <Text style={{
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.25)',
                  textAlign: 'center',
                  marginBottom: 20,
                }}>
                  {transcript}
                </Text>
              ) : null}
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                {responseWords.map((word, idx) => (
                  <WordNode
                    key={`w-${idx}`}
                    word={word}
                    visible={idx < visibleWordCount}
                  />
                ))}
              </View>

              <Animated.View
                style={[
                  {
                    width: 24,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.10)',
                    marginTop: 24,
                  },
                  responseLineStyle,
                ]}
              />
            </View>
          )}
        </Pressable>

        {/* Ghost inactivity text */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: H * 0.65,
              alignItems: 'center',
            },
            ghostStyle,
          ]}
        >
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 13,
              color: 'rgba(255,255,255,0.2)',
            }}
          >
            I'll remember this.
          </Text>
        </Animated.View>

        {/* WaveformCurve */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: H * 0.7 - 90,
            },
            waveContainerStyle,
          ]}
        >
          <VoiceBars amplitudes={amplitudes} visible={appState === 'recording'} />
        </Animated.View>

        {/* Mic button */}
        {(appState === 'idle' || appState === 'recording') && (
          <View
            style={{
              position: 'absolute',
              bottom: insets.bottom + 108,
              left: 0,
              right: 0,
              alignItems: 'center',
            }}
          >
            <Pressable
              onPressIn={() => {
                hideGhost();
                console.log('[VOICE] TAP RECEIVED — appState:', appStateRef.current);
                if (appStateRef.current === 'idle') transitionToRecording();
              }}
              onPressOut={() => {
                console.log('[VOICE] STOP TAPPED — appState:', appStateRef.current);
                if (appStateRef.current === 'recording') transitionToThinking();
              }}
              style={({ pressed }) => ({
                width: 64,
                height: 64,
                borderRadius: 32,
                borderWidth: 1.5,
                borderColor: (appState === 'recording' || pressed) ? '#FF2D55' : 'rgba(255,255,255,0.25)',
                backgroundColor: (appState === 'recording' || pressed)
                  ? 'rgba(255,45,85,0.18)'
                  : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <Ionicons
                name="mic"
                size={24}
                color={(appState === 'recording') ? '#FF2D55' : 'rgba(255,255,255,0.55)'}
              />
            </Pressable>
          </View>
        )}

        {/* Error message — center screen, unmissable */}
        {/* When savedAudioUri is set, the overlay is tappable and calls retryTranscription */}
        {errorMsg !== null && (
          <View
            pointerEvents={savedAudioUri ? 'box-none' : 'none'}
            style={{
              position: 'absolute',
              left: 0, right: 0, top: 0, bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 40,
            }}
          >
            {savedAudioUri ? (
              <Pressable onPress={retryTranscription} hitSlop={20}>
                <Text
                  style={{
                    fontFamily: FONTS.serif,
                    fontStyle: 'italic',
                    fontSize: 16,
                    color: 'rgba(255,45,85,0.75)',
                    textAlign: 'center',
                    lineHeight: 26,
                  }}
                >
                  {errorMsg}
                </Text>
              </Pressable>
            ) : (
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 16,
                  color: 'rgba(255,255,255,0.75)',
                  textAlign: 'center',
                  lineHeight: 26,
                }}
              >
                {errorMsg}
              </Text>
            )}
          </View>
        )}

        {/* Text input (swipe-up mode) */}
        {showInput && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                borderTopWidth: 0.5,
                borderColor: 'rgba(255,255,255,0.08)',
              },
              inputContainerStyle,
            ]}
          >
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
              <TextInput
                autoFocus
                value={textValue}
                onChangeText={(v) => { hideGhost(); setTextValue(v); }}
                returnKeyType="send"
                onSubmitEditing={() => sendText(textValue)}
                style={{
                  backgroundColor: 'transparent',
                  paddingVertical: 16,
                  paddingHorizontal: 24,
                  paddingBottom: insets.bottom + 16,
                  fontFamily: FONTS.serif,
                  fontSize: 17,
                  color: 'rgba(255,255,255,0.88)',
                  textAlign: isRTL ? 'right' : 'left',
                }}
                placeholder=""
                placeholderTextColor="transparent"
              />
            </KeyboardAvoidingView>
          </Animated.View>
        )}
      </View>
    </GestureDetector>
    </Animated.View>
  );
}
