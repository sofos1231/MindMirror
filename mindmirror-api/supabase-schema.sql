CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  summary TEXT NOT NULL,
  mood TEXT,
  key_topics TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE INDEX idx_messages_user_id ON public.messages(user_id, created_at);
CREATE INDEX idx_memories_user_id ON public.memories(user_id, created_at DESC);
CREATE INDEX idx_journal_user_date ON public.journal_entries(user_id, date);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can manage own messages" ON public.messages FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view own memories" ON public.memories FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view own journal" ON public.journal_entries FOR ALL USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- MIGRATION: Feature roadmap additions
-- ============================================================

-- Extend messages table
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS memory_save_status TEXT DEFAULT 'none'
    CHECK (memory_save_status IN ('none','permanent','seasonal'));

-- Extend memories table
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'permanent'
    CHECK (type IN ('permanent','seasonal','ephemeral')),
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confidence REAL DEFAULT 0.8
    CHECK (confidence BETWEEN 0 AND 1),
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Extend profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tone TEXT DEFAULT 'gentle'
    CHECK (tone IN ('gentle','direct','no_bs')),
  ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';

-- memory_evidence: links a memory to the source message(s) that produced it
CREATE TABLE IF NOT EXISTS public.memory_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  source_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  excerpt TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- return_hooks: AI-generated re-engagement topics
CREATE TABLE IF NOT EXISTS public.return_hooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  dismissed_at TIMESTAMPTZ
);

-- daily_sentences: one-sentence daily summaries
CREATE TABLE IF NOT EXISTS public.daily_sentences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  sentence TEXT NOT NULL,
  style TEXT DEFAULT 'plain' CHECK (style IN ('plain','poetic','cinematic')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- insights: pattern-recognition cards
CREATE TABLE IF NOT EXISTS public.insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trigger TEXT NOT NULL,
  pattern TEXT NOT NULL,
  cost TEXT,
  experiment TEXT,
  confidence REAL DEFAULT 0.8 CHECK (confidence BETWEEN 0 AND 1),
  evidence_snippets JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- weekly_letters: Mirror Moment weekly reflections
CREATE TABLE IF NOT EXISTS public.weekly_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  letter TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_memory_evidence_memory_id ON public.memory_evidence(memory_id);
CREATE INDEX IF NOT EXISTS idx_return_hooks_user ON public.return_hooks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_sentences_user_date ON public.daily_sentences(user_id, date);
CREATE INDEX IF NOT EXISTS idx_insights_user ON public.insights(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_weekly_letters_user ON public.weekly_letters(user_id, week_start DESC);

-- people: relationship graph nodes
CREATE TABLE IF NOT EXISTS public.people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mention_count INTEGER DEFAULT 1,
  last_mentioned_at TIMESTAMPTZ DEFAULT NOW(),
  sentiment_history JSONB DEFAULT '[]',
  user_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_people_user ON public.people(user_id, mention_count DESC);

-- shadow_topics: topics the user avoids or never resolves
CREATE TABLE IF NOT EXISTS public.shadow_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  first_mentioned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  mention_count INTEGER NOT NULL DEFAULT 1,
  deflection_count INTEGER NOT NULL DEFAULT 0,
  last_deflection_at TIMESTAMPTZ,
  last_surfaced_at TIMESTAMPTZ,
  mention_log JSONB DEFAULT '[]',
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, topic)
);

CREATE INDEX IF NOT EXISTS idx_shadow_topics_user ON public.shadow_topics(user_id, resolved, first_mentioned_at);

-- time_capsules: delivery metadata only — content stored client-side
CREATE TABLE IF NOT EXISTS public.time_capsules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delivery_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_time_capsules_user ON public.time_capsules(user_id, delivery_date);

-- hard_questions: one per user per day — cached so it doesn't regenerate on every open
CREATE TABLE IF NOT EXISTS public.hard_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  question TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_hard_questions_user ON public.hard_questions(user_id, date DESC);

ALTER TABLE public.hard_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own hard_questions" ON public.hard_questions FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- PHASE 8 — SHARED ANIMA (architecture)
-- ============================================================

-- Visibility on memories: private (default) or shared with partner
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'private'
    CHECK (visibility IN ('private', 'shared'));

-- Visibility on insights: private (default) or shared with partner
ALTER TABLE public.insights
  ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'private'
    CHECK (visibility IN ('private', 'shared'));

-- shared_connections: tracks paired users
-- user_a = initiator, user_b = acceptor (null until accepted)
-- invite_code: 6-char alphanumeric, shared out-of-band
CREATE TABLE IF NOT EXISTS public.shared_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'paused', 'disconnected')),
  invite_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_shared_connections_user_a ON public.shared_connections(user_a_id);
CREATE INDEX IF NOT EXISTS idx_shared_connections_user_b ON public.shared_connections(user_b_id);
CREATE INDEX IF NOT EXISTS idx_shared_connections_code ON public.shared_connections(invite_code)
  WHERE status = 'pending';

ALTER TABLE public.shared_connections ENABLE ROW LEVEL SECURITY;

-- Each user can see connections where they are party to the connection
CREATE POLICY "Users can manage own shared_connections" ON public.shared_connections
  FOR ALL USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- user_a can see their own pending invites (before user_b joins)
CREATE POLICY "Initiator can see pending connection" ON public.shared_connections
  FOR SELECT USING (auth.uid() = user_a_id AND status = 'pending');

ALTER TABLE public.time_capsules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own time_capsules" ON public.time_capsules FOR ALL USING (auth.uid() = user_id);

ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own people" ON public.people FOR ALL USING (auth.uid() = user_id);

ALTER TABLE public.shadow_topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own shadow_topics" ON public.shadow_topics FOR ALL USING (auth.uid() = user_id);

-- RLS
ALTER TABLE public.memory_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_hooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_sentences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_letters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own memory_evidence" ON public.memory_evidence
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.memories m WHERE m.id = memory_id AND m.user_id = auth.uid())
  );

CREATE POLICY "Users can manage own return_hooks" ON public.return_hooks
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own daily_sentences" ON public.daily_sentences
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own insights" ON public.insights
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own weekly_letters" ON public.weekly_letters
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- ANIMA NAVIGATION & ARCHITECTURE — new tables
-- ============================================================

-- daily_observation: Anima's opening observation sentence, one per user per day
CREATE TABLE IF NOT EXISTS public.daily_observation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  sentence TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_observation_user ON public.daily_observation(user_id, date DESC);
ALTER TABLE public.daily_observation ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own daily_observation" ON public.daily_observation
  FOR ALL USING (auth.uid() = user_id);

-- portraits: weekly AI portrait paragraph of the user (3-4 sentences, third-person)
CREATE TABLE IF NOT EXISTS public.portraits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  portrait TEXT NOT NULL,
  week_start DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_portraits_user ON public.portraits(user_id, week_start DESC);
ALTER TABLE public.portraits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own portraits" ON public.portraits
  FOR ALL USING (auth.uid() = user_id);

-- chapters: AI-named life phases detected from journal + memories
CREATE TABLE IF NOT EXISTS public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  is_current BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chapters_user ON public.chapters(user_id, created_at DESC);
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own chapters" ON public.chapters
  FOR ALL USING (auth.uid() = user_id);

-- audit_history: log of key events for the "My audit" section
CREATE TABLE IF NOT EXISTS public.audit_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'memory_saved','memory_deleted','insight_generated',
    'journal_generated','chapter_created','portrait_generated'
  )),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_history_user ON public.audit_history(user_id, created_at DESC);
ALTER TABLE public.audit_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own audit_history" ON public.audit_history
  FOR ALL USING (auth.uid() = user_id);

-- push_contexts: local notification payloads pending delivery or recently tapped
CREATE TABLE IF NOT EXISTS public.push_contexts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  context_type TEXT NOT NULL CHECK (context_type IN (
    'smart_question','calendar','photo','location'
  )),
  payload JSONB NOT NULL DEFAULT '{}',
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_contexts_user ON public.push_contexts(user_id, created_at DESC);
ALTER TABLE public.push_contexts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own push_contexts" ON public.push_contexts
  FOR ALL USING (auth.uid() = user_id);

-- conversations: one row per session day — stores AI-generated summary + title
-- Used to inject past context into future sessions without showing raw message history
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  title TEXT,           -- 2-3 word poetic title, e.g. "the quiet shift"
  summary TEXT,         -- 2-3 sentence session summary (third-person, observational)
  message_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_conversations_user ON public.conversations(user_id, date DESC);
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own conversations" ON public.conversations
  FOR ALL USING (auth.uid() = user_id);

-- places: every location mentioned by the user
-- Coordinates are stored AES-256-GCM encrypted; never logged; only place name goes to Claude.
-- glow_intensity (0.0–1.0) drives the map pin brightness — grows with mention_count.
CREATE TABLE IF NOT EXISTS public.places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,                         -- exactly as the user said it
  lat_encrypted TEXT,                         -- AES-256-GCM: iv:tag:ciphertext (hex)
  lng_encrypted TEXT,                         -- AES-256-GCM: iv:tag:ciphertext (hex)
  geocoded BOOLEAN NOT NULL DEFAULT FALSE,    -- true once coordinates have been stored
  mention_count INTEGER NOT NULL DEFAULT 1,
  glow_intensity FLOAT NOT NULL DEFAULT 0.3, -- 0.0–1.0, derived from mention_count
  emotional_context TEXT,                     -- one-phrase feeling around this place
  first_mentioned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_mentioned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_places_user ON public.places(user_id, mention_count DESC);
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own places" ON public.places
  FOR ALL USING (auth.uid() = user_id);

-- place_memories: connects each place to the memories and people mentioned in the same context
CREATE TABLE IF NOT EXISTS public.place_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  memory_id UUID REFERENCES public.memories(id) ON DELETE SET NULL,
  person_id UUID REFERENCES public.people(id) ON DELETE SET NULL,
  context_excerpt TEXT,                       -- short quote from the message (max ~150 chars)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_place_memories_place ON public.place_memories(place_id);
ALTER TABLE public.place_memories ENABLE ROW LEVEL SECURITY;
-- Access via place ownership — users can only reach rows where the place belongs to them
CREATE POLICY "Users can manage own place_memories" ON public.place_memories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.places p
      WHERE p.id = place_id AND p.user_id = auth.uid()
    )
  );
