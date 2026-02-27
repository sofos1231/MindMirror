// Shared types matching backend API response shapes exactly

export interface Message {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  category: string | null;
  created_at: string;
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

// API request types
export interface SendMessageRequest {
  content: string;
}

export interface GenerateJournalRequest {
  date?: string;
}
