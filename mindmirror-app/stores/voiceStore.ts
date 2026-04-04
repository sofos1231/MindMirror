import { create } from 'zustand';

export type VoiceRecordingState = 'idle' | 'recording' | 'transcribing';
export type VoiceSessionState = 'idle' | 'recording' | 'processing' | 'done' | 'error';

interface VoiceStore {
  // Hold-to-record in chat
  recordingState: VoiceRecordingState;
  metering: number; // 0–1 normalized amplitude
  recordingDuration: number; // seconds
  transcribedText: string | null;

  // Walk-and-talk session mode
  sessionState: VoiceSessionState;
  sessionDuration: number; // seconds
  sessionTranscript: string | null;
  sessionAiResponse: string | null;
  sessionError: string | null;

  // TTS toggle
  ttsEnabled: boolean;

  // Actions
  setRecordingState: (s: VoiceRecordingState) => void;
  setMetering: (v: number) => void;
  setRecordingDuration: (d: number) => void;
  setTranscribedText: (t: string | null) => void;
  clearTranscription: () => void;

  setSessionState: (s: VoiceSessionState) => void;
  setSessionDuration: (d: number) => void;
  setSessionTranscript: (t: string | null) => void;
  setSessionAiResponse: (r: string | null) => void;
  setSessionError: (e: string | null) => void;
  resetSession: () => void;

  toggleTts: () => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  recordingState: 'idle',
  metering: 0,
  recordingDuration: 0,
  transcribedText: null,

  sessionState: 'idle',
  sessionDuration: 0,
  sessionTranscript: null,
  sessionAiResponse: null,
  sessionError: null,

  ttsEnabled: false,

  setRecordingState: (s) => set({ recordingState: s }),
  setMetering: (v) => set({ metering: v }),
  setRecordingDuration: (d) => set({ recordingDuration: d }),
  setTranscribedText: (t) => set({ transcribedText: t }),
  clearTranscription: () => set({ transcribedText: null }),

  setSessionState: (s) => set({ sessionState: s }),
  setSessionDuration: (d) => set({ sessionDuration: d }),
  setSessionTranscript: (t) => set({ sessionTranscript: t }),
  setSessionAiResponse: (r) => set({ sessionAiResponse: r }),
  setSessionError: (e) => set({ sessionError: e }),
  resetSession: () =>
    set({
      sessionState: 'idle',
      sessionDuration: 0,
      sessionTranscript: null,
      sessionAiResponse: null,
      sessionError: null,
    }),

  toggleTts: () => set((s) => ({ ttsEnabled: !s.ttsEnabled })),
}));
