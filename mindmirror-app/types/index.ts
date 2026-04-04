// Shared types matching backend API response shapes exactly

export interface Message {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  image_url?: string;
  memory_save_status?: 'none' | 'permanent' | 'seasonal';
  created_at: string;
  /** Frontend-only — true while tokens are arriving, false when stream completed, undefined for history */
  isStreaming?: boolean;
}

export interface ImageMessage {
  id: string;
  image_url: string;
  created_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  category: string | null;
  type: 'permanent' | 'seasonal' | 'ephemeral';
  expires_at?: string | null;
  confidence: number;
  tags: string[];
  visibility: Visibility;
  created_at: string;
}

export interface MemoryEvidence {
  id: string;
  memory_id: string;
  source_message_id: string | null;
  excerpt: string;
  created_at: string;
}

export interface MemoryCandidate {
  messageId: string;
  candidate: string;
  confidence: number;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  date: string;
  summary: string;
  mood: string | null;
  key_topics: string[];
  created_at: string;
}

export interface ReturnHook {
  id: string;
  user_id: string;
  topic: string;
  created_at: string;
  dismissed_at: string | null;
}

export interface DailySentence {
  id: string;
  user_id: string;
  date: string;
  sentence: string;
  style: 'plain' | 'poetic' | 'cinematic';
  created_at: string;
}

export interface Insight {
  id: string;
  user_id: string;
  trigger: string;
  pattern: string;
  cost: string;
  experiment: string;
  confidence: number;
  evidence_snippets: string[];
  visibility: Visibility;
  created_at: string;
}

export interface WeeklyLetter {
  id: string;
  user_id: string;
  week_start: string;
  letter: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  display_name: string | null;
  tone: 'gentle' | 'direct' | 'no_bs';
  preferences: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface SentimentEntry {
  sentiment: 'positive' | 'neutral' | 'tense' | 'avoided';
  excerpt: string;
  date: string;
}

export interface Person {
  id: string;
  user_id: string;
  name: string;
  mention_count: number;
  last_mentioned_at: string;
  sentiment_history: SentimentEntry[];
  user_notes: string | null;
  created_at: string;
}

// Phase 8 — Shared Anima (architecture)

export type ConnectionStatus = 'pending' | 'active' | 'paused' | 'disconnected';
export type Visibility = 'private' | 'shared';

export interface SharedConnection {
  id: string;
  user_a_id: string;
  user_b_id: string | null;
  status: ConnectionStatus;
  invite_code: string | null;   // null after accepted
  created_at: string;
  accepted_at: string | null;
}

export interface SharedObservation {
  observation: string;
  theme: string;
}

export interface TimeCapsuleIndexEntry {
  id: string;
  deliveryDate: string;    // ISO date string YYYY-MM-DD
  writtenAt: string;       // ISO datetime
  notificationId: string | null;
  delivered: boolean;
}

export interface TimeCapsuleLetter {
  id: string;
  letter: string;
  deliveryDate: string;
  writtenAt: string;
}

export interface ShadowMentionEntry {
  date: string;
  excerpt: string;
  deflected: boolean;
}

export interface ShadowTopic {
  id: string;
  user_id: string;
  topic: string;
  first_mentioned_at: string;
  mention_count: number;
  deflection_count: number;
  last_deflection_at: string | null;
  last_surfaced_at: string | null;
  mention_log: ShadowMentionEntry[];
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
}

export interface DailyObservation {
  id: string;
  user_id: string;
  date: string;
  sentence: string;
  created_at: string;
}

export interface Portrait {
  id: string;
  user_id: string;
  portrait: string;
  week_start: string;
  created_at: string;
}

export interface Chapter {
  id: string;
  user_id: string;
  title: string;
  summary: string | null;
  is_current: boolean;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  user_id: string;
  event_type: 'memory_saved' | 'memory_deleted' | 'insight_generated' | 'journal_generated' | 'chapter_created' | 'portrait_generated';
  description: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  date: string;
  title: string | null;
  summary: string | null;
  message_count: number;
  created_at: string;
}

export interface Place {
  id: string;
  user_id: string;
  name: string;
  mention_count: number;
  glow_intensity: number;
  lat: number | null;
  lng: number | null;
  emotional_context: string | null;
  geocoded: boolean;
  created_at: string;
}

export interface PlaceContext {
  memories: Array<{ id: string; content: string; created_at: string }>;
  people: Array<{ id: string; name: string; mention_count: number }>;
}

// API request types
export interface SendMessageRequest {
  content?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface GenerateJournalRequest {
  date?: string;
}
