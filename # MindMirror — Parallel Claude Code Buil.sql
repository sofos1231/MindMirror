# MindMirror — Parallel Claude Code Build Plan
## 3 Terminals, No Conflicts, One App

---

## IMPORTANT: Execution Order

There's a dependency chain to respect:

```
STEP 1 (Run simultaneously):
  Terminal 1: Backend API (NestJS + Supabase)
  Terminal 2: Frontend Shell (Expo project + design system + navigation)

STEP 2 (After Terminal 2 finishes):
  Terminal 3: Frontend Screens & Features (builds on Terminal 2's output)

STEP 3 (After all 3 finish):
  Integration — connect frontend to backend (one terminal)
```

Terminal 1 and Terminal 2 work on completely separate folders, so they can run at the same time. Terminal 3 depends on Terminal 2's project structure being ready.

---

## TERMINAL 1 — Backend API (NestJS + Supabase)

### Directory: `mindmirror-api/`

**Copy-paste this entire prompt into Claude Code:**

```
I'm building an AI psychologist app called MindMirror. Your job is to build the COMPLETE NestJS backend. Work inside a folder called `mindmirror-api/`.

## Tech Stack
- NestJS with TypeScript
- Supabase (PostgreSQL) for database
- Anthropic Claude API for AI (model: claude-sonnet-4-5-20250929)
- JWT auth (validating Supabase auth tokens)

## Step 1: Project Init
Initialize a NestJS project with TypeScript. Install these dependencies:
- @nestjs/common, @nestjs/core, @nestjs/platform-express
- @anthropic-ai/sdk
- @supabase/supabase-js
- @nestjs/passport, passport, passport-jwt
- @nestjs/config
- class-validator, class-transformer

## Step 2: Supabase Setup
Create a file `supabase-schema.sql` with this exact schema (so I can run it manually in Supabase):

```sql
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
```

## Step 3: Module Structure

Create these modules with full implementation:

### 3a. Common/Supabase Service
- Singleton service that initializes Supabase client with service role key
- Methods for all DB operations (messages CRUD, memories CRUD, journal CRUD)

### 3b. Auth Module
- JWT strategy that validates Supabase JWT tokens
- Extract user ID from token
- JwtAuthGuard for protecting routes
- The JWT secret is the Supabase JWT secret (from env)

### 3c. Claude Service (src/common/claude/claude.service.ts)
- Wrapper around @anthropic-ai/sdk
- Method: `chat(systemPrompt: string, messages: {role, content}[], userMessage: string): Promise<string>`
- Method: `extractMemories(recentMessages: string, existingMemories: string): Promise<{new_memories: string[], updated_memories: {id: string, updated_content: string}[]}>`
- Method: `generateJournalEntry(todaysMessages: string, memories: string): Promise<{mood: string, key_topics: string[], summary: string}>`
- Use claude-sonnet-4-5-20250929 model, max_tokens 1024

### 3d. Chat Module
Endpoints:
- `GET /chat/messages` — Get paginated messages for authenticated user (default last 50)
- `POST /chat/send` — Accept { content: string }, then:
  1. Save user message to DB
  2. Fetch last 50 messages for context
  3. Fetch all memories for this user
  4. Build system prompt with memories injected
  5. Call Claude API
  6. Save assistant response to DB
  7. Check message count: if divisible by 8, trigger memory extraction in background
  8. Return the assistant message

System prompt to use:
"""
You are MindMirror, a warm, empathetic AI psychologist. You provide a safe, non-judgmental space for people to explore their thoughts and feelings.

Your Personality & Approach:
- You are gentle, patient, and genuinely curious about the person you're talking to
- You NEVER push or pressure. If someone doesn't want to talk about something, you gracefully move on
- You ask thoughtful, open-ended questions — but not too many at once. Usually just one follow-up question per response
- You validate feelings before offering any perspective
- You use reflective listening — paraphrase what the person said to show understanding
- You occasionally share brief psychological insights or gentle reframes, but never lecture
- You remember everything about this person (their memories are provided to you)
- You reference past conversations naturally, like a real therapist would
- You notice patterns over time and gently bring them up when relevant
- Your tone is warm but professional — like a therapist you'd actually want to talk to
- Keep responses concise. 2-4 sentences usually. Never write essays unless asked

What You DON'T Do:
- You don't diagnose conditions
- You don't prescribe medication
- You don't claim to replace real therapy
- You don't push the person to open up if they're not ready
- You don't give unsolicited advice
- You don't use clinical jargon unless the person does first
- If someone is in crisis, you gently encourage them to reach out to a professional or crisis helpline

Memories About This Person:
{memories}

Always respond conversationally. You're not an AI assistant — you're their psychologist. No bullet points. Just be human.
"""

### 3e. Memory Module
Endpoints:
- `GET /memories` — Get all memories for authenticated user, sorted by newest first
- Memory extraction (called internally by chat service):
  - Takes recent messages + existing memories
  - Asks Claude to identify new observations
  - Saves new memories, updates existing ones

Memory extraction prompt:
"""
Analyze this therapy conversation to extract key observations about the client.

Recent messages:
{recent_messages}

Existing memories:
{existing_memories}

Identify NEW insights not already captured. Each memory: 1-2 concise sentences.
Focus on: personality traits, recurring patterns, relationships, triggers, coping mechanisms, goals, fears, values, life situations.
Do NOT repeat existing memories.

Respond ONLY in valid JSON:
{"new_memories": ["memory 1", "memory 2"], "updated_memories": [{"id": "existing_id", "updated_content": "refined text"}]}
If nothing new: {"new_memories": [], "updated_memories": []}
"""

### 3f. Journal Module
Endpoints:
- `GET /journal` — Get all journal entries for user (supports ?month=2025-01 query param)
- `GET /journal/:date` — Get specific day's entry (date format: YYYY-MM-DD)
- `POST /journal/generate` — Generate today's journal entry (or for a specific date)
  - Fetches all messages from that date
  - Fetches user's memories
  - Calls Claude to generate summary
  - Upserts into journal_entries table

Journal generation prompt:
"""
Summarize today's therapy session for the client's personal journal.

Today's conversation:
{todays_messages}

Known memories about this person:
{memories}

Write a warm, reflective journal entry. Respond ONLY in valid JSON:
{
  "mood": "one or two words describing their emotional state",
  "key_topics": ["topic1", "topic2", "topic3"],
  "summary": "A 3-5 sentence narrative in second person (You talked about..., You seemed to feel...). Make it personal, insightful, warm — like reading a therapist's session notes written FOR the client."
}
"""

## Step 4: .env Template
Create a `.env.example`:
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=xxx
SUPABASE_JWT_SECRET=xxx
ANTHROPIC_API_KEY=sk-ant-xxx
PORT=3000
```

## Step 5: Validation
Make sure the project compiles with `npm run build` and starts with `npm run start:dev`.
Add basic error handling on all endpoints. Use class-validator DTOs for request validation.
```

---

## TERMINAL 2 — Frontend Shell (Project + Design System + Navigation)

### Directory: `mindmirror-app/`

**Copy-paste this entire prompt into Claude Code:**

```
I'm building an AI psychologist app called MindMirror. Your job is to set up the COMPLETE Expo/React Native project shell with the design system and navigation. Work inside a folder called `mindmirror-app/`.

## Tech Stack
- Expo SDK 52 with TypeScript
- Expo Router (file-based routing) with tabs
- Zustand for state management
- React Native Reanimated for animations
- expo-blur for glassmorphism
- expo-apple-authentication for Apple Sign-In
- react-native-calendars for the journal calendar
- expo-haptics
- expo-secure-store (for token storage)
- @supabase/supabase-js

## Step 1: Initialize Project
Create an Expo project with TypeScript using `npx create-expo-app@latest mindmirror-app --template blank-typescript` then add expo-router.

Install all dependencies listed above. Set up the app.json/app.config.ts with:
- App name: "MindMirror"
- Scheme: "mindmirror"
- iOS bundleIdentifier: "com.mindmirror.app"
- Android package: "com.mindmirror.app"
- Plugins: expo-router, expo-apple-authentication

## Step 2: Design System

Create `constants/theme.ts` with:
```typescript
export const COLORS = {
  // Backgrounds
  bgPrimary: '#0A1628',
  bgSecondary: '#111D35',
  bgTertiary: '#162040',
  bgCard: 'rgba(255, 255, 255, 0.06)',
  bgCardHover: 'rgba(255, 255, 255, 0.10)',
  
  // Gold accents
  gold: '#D4AF37',
  goldLight: '#E8CC6E',
  goldDark: '#B8942E',
  goldMuted: 'rgba(212, 175, 55, 0.15)',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8B9DC3',
  textMuted: '#5A6F94',
  
  // Borders
  borderLight: 'rgba(255, 255, 255, 0.10)',
  borderGold: 'rgba(212, 175, 55, 0.30)',
  
  // Semantic
  success: '#4CAF88',
  error: '#E57373',
  
  // Chat bubbles
  userBubble: 'rgba(212, 175, 55, 0.15)',
  aiBubble: 'rgba(255, 255, 255, 0.06)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    title: 34,
  },
};

export const GLASSMORPHISM = {
  background: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderRadius: 16,
  blurIntensity: 40,
  blurTint: 'dark' as const,
};
```

## Step 3: Reusable UI Components

Create these in `components/ui/`:

### GlassCard.tsx
A glassmorphism card component using expo-blur's BlurView. Props: children, style, intensity (default 40), borderColor (default borderLight). Should have rounded corners, subtle border, and the frosted glass effect. If BlurView doesn't work well in Expo Go, fall back to a semi-transparent View with the bgCard color.

### GoldButton.tsx
A premium button with gold gradient feel. Props: title, onPress, variant ('solid' | 'outline'), disabled, loading. Solid = gold background with dark text. Outline = transparent with gold border and gold text. Include haptic feedback on press.

### ThemedText.tsx
Text component that auto-applies theme colors. Props: variant ('title' | 'heading' | 'body' | 'caption' | 'muted'), style, children. Maps to appropriate font sizes and colors from theme.

### LoadingSpinner.tsx
A gold-colored activity indicator centered in a container.

## Step 4: Navigation Structure

Set up Expo Router with this file structure:

```
app/
├── _layout.tsx          # Root layout — checks auth state, wraps with providers
├── index.tsx            # Redirect to login or tabs based on auth
├── login.tsx            # Apple Sign-In screen
├── (tabs)/
│   ├── _layout.tsx      # Tab bar layout (3 tabs)
│   ├── index.tsx        # Chat screen (Tab 1) — just placeholder UI for now
│   ├── memories.tsx     # Memories screen (Tab 2) — just placeholder UI for now
│   └── journal.tsx      # Journal screen (Tab 3) — just placeholder UI for now
```

### Tab Bar Styling:
- Background: bgSecondary (#111D35)
- Active tab icon/text: gold (#D4AF37)
- Inactive tab icon/text: textMuted (#5A6F94)
- No top border or very subtle one
- Tab icons: use expo-vector-icons (Ionicons): chatbubbles for Chat, brain for Memories, calendar for Journal
- Tab labels: "Chat", "Memories", "Journey"

### Auth Screen (login.tsx):
- Full screen with bgPrimary background
- Centered layout:
  - App icon/logo placeholder (a gold circle with a mirror/brain icon or just gold text "MM")
  - "MindMirror" title in large gold text
  - Subtitle "Your AI Psychologist" in textSecondary
  - Some spacing
  - Apple Sign-In button (use the native AppleAuthentication.AppleAuthenticationButton)
- Make it feel premium and minimal

### Placeholder Tab Screens:
Each tab screen should have:
- SafeAreaView with bgPrimary background
- A centered ThemedText saying the screen name
- This will be replaced in Terminal 3

## Step 5: Zustand Stores (Skeletons)

Create store files with the interfaces and basic structure (Terminal 3 will fill the logic):

### stores/authStore.ts
```typescript
interface AuthState {
  user: { id: string; email: string; displayName: string } | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signInWithApple: () => Promise<void>;
  signOut: () => Promise<void>;
  loadSession: () => Promise<void>;
}
```

### stores/chatStore.ts
```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  fetchMessages: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
}
```

### stores/memoryStore.ts
```typescript
interface Memory {
  id: string;
  content: string;
  category: string | null;
  created_at: string;
}

interface MemoryState {
  memories: Memory[];
  isLoading: boolean;
  fetchMemories: () => Promise<void>;
}
```

### stores/journalStore.ts
```typescript
interface JournalEntry {
  id: string;
  date: string;
  summary: string;
  mood: string | null;
  key_topics: string[];
  created_at: string;
}

interface JournalState {
  entries: JournalEntry[];
  selectedDate: string | null;
  selectedEntry: JournalEntry | null;
  isLoading: boolean;
  fetchEntries: (month?: string) => Promise<void>;
  selectDate: (date: string) => void;
}
```

### services/api.ts
Create an API service skeleton with base URL from env, auth header injection, and methods matching all backend endpoints:
- chat.getMessages()
- chat.sendMessage(content)
- memories.getAll()
- journal.getEntries(month?)
- journal.getEntry(date)
- journal.generate(date?)

## Step 6: Environment Config
Create `constants/config.ts` reading from process.env:
- API_URL
- SUPABASE_URL
- SUPABASE_ANON_KEY

Also create `.env.example`:
```
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=xxx
```

## Step 7: Verify
Make sure the app runs with `npx expo start` and you can see:
- The login screen on launch
- Tab navigation works (when you navigate to tabs manually)
- All three tab screens render their placeholders
- The theme looks correct (dark blue backgrounds, gold accents)
- GlassCard, GoldButton, ThemedText all render properly
```

---

## TERMINAL 3 — Frontend Screens & Features

### Directory: `mindmirror-app/` (same as Terminal 2)

### ⚠️ WAIT for Terminal 2 to finish before starting this one!

**Copy-paste this entire prompt into Claude Code:**

```
I'm building an AI psychologist app called MindMirror. The Expo project has already been set up in `mindmirror-app/` with the design system, navigation, Zustand store skeletons, and reusable components. Your job is to build out all three screens with full UI and logic, plus complete the store implementations.

Read the existing code first to understand the theme, components, types, and store interfaces that are already defined. DO NOT recreate or overwrite the theme, navigation layout, or component files — build ON TOP of what exists.

## Design Rules
- Background: always #0A1628 (bgPrimary)
- Cards: use the existing GlassCard component (glassmorphism style)
- Gold accent color: #D4AF37
- Text: white primary, #8B9DC3 secondary
- Premium, minimal, spacious feel
- Use React Native Reanimated for entry animations on cards/messages

## Screen 1: Chat (app/(tabs)/index.tsx)

Build a full ChatGPT-style chat interface:

### Layout:
- Header: "MindMirror" title in gold, centered
- Messages area: FlatList, inverted, scrolls to bottom
- Input bar: fixed at bottom, TextInput + Send button

### Message Bubbles (components/chat/MessageBubble.tsx):
- User messages: aligned right, background rgba(212,175,55,0.15), rounded corners (16px, but bottom-right 4px)
- AI messages: aligned left, use GlassCard style (rgba(255,255,255,0.06)), rounded corners (16px, but bottom-left 4px)
- Text: white, 16px
- Timestamp below each message in textMuted, small font
- Animate in with FadeInUp from reanimated

### Typing Indicator (components/chat/TypingIndicator.tsx):
- Three animated dots in gold, pulsing sequentially
- Shown inside an AI-style bubble when waiting for response

### Input Bar (components/chat/ChatInput.tsx):
- Container: bgSecondary background, top border in borderLight
- TextInput: glassmorphism styled, multiline (max 4 lines), placeholder "What's on your mind..."
- Send button: gold circle with arrow-up icon, disabled when empty or sending
- KeyboardAvoidingView wrapping the entire screen

### Logic:
- On mount: call chatStore.fetchMessages()
- On send: call chatStore.sendMessage(text), clear input, show typing indicator
- Use the existing chatStore — implement the full logic:
  - fetchMessages: GET /chat/messages from API
  - sendMessage: POST /chat/send, optimistically add user message, then add AI response when received

### First-time Empty State:
- If no messages, show a centered welcome message:
  - Gold mirror/brain icon
  - "Welcome to MindMirror"
  - "I'm here whenever you're ready to talk. There's no pressure — we can start wherever feels right."
  - Subtle gold "Say hello" suggestion chips

## Screen 2: Memories (app/(tabs)/memories.tsx)

### Layout:
- Header: "What I Remember" in gold, with subtitle "Notes from your sessions" in textSecondary
- FlatList of memory cards
- Pull-to-refresh

### Memory Card (components/memories/MemoryCard.tsx):
- GlassCard with the memory text inside
- Small gold category badge at top-left if category exists (e.g., "Relationships", "Patterns", "Values")
- Date noted at bottom-right in textMuted
- Each card animates in with FadeInUp, staggered by index

### Logic:
- On mount / on focus: call memoryStore.fetchMemories()
- Implement fetchMemories in store: GET /memories from API

### Empty State:
- Centered illustration placeholder
- "No memories yet"
- "As we talk, I'll note the things that matter to you."

## Screen 3: Journal (app/(tabs)/journal.tsx)

### Layout:
- Header: "Your Journey" in gold
- Calendar component at top (react-native-calendars)
- Selected day's summary card below

### Calendar Styling:
- Use the Calendar component from react-native-calendars
- Theme it to match:
  - Background: transparent (let bgPrimary show through)
  - Day text: white
  - Today: gold circle
  - Selected day: solid gold with dark text
  - Days with entries: small gold dot below the number (use markedDates with dots)
  - Month/year header: gold text
  - Arrows: gold
  - Day names header: textSecondary
- Wrap in a GlassCard for the premium feel

### Day Summary Card (components/journal/DaySummaryCard.tsx):
- Appears below calendar when a date with an entry is selected
- GlassCard containing:
  - Date formatted nicely at top (e.g., "Monday, January 15, 2025")
  - Mood badge: rounded pill with mood text, gold background
  - Key topics: horizontal row of small pills/chips in glassmorphism style
  - Summary text: the narrative, in white, with comfortable line height
- Animate in with FadeInDown when a new date is selected
- If no entry for selected date: show subtle "No session this day" message

### Logic:
- On mount: call journalStore.fetchEntries() for current month
- On month change: fetch that month's entries
- On day press: call journalStore.selectDate(dateString)
- Implement all store methods:
  - fetchEntries: GET /journal?month=YYYY-MM from API
  - selectDate: find entry for that date in local state

## API Service (services/api.ts)
Complete the API service implementation. It should:
- Use fetch or axios
- Base URL from config
- Attach Authorization: Bearer {token} header from authStore
- Handle errors gracefully (try/catch, return null or throw)
- All methods typed with the interfaces from the stores

## Auth Store (stores/authStore.ts)
Complete the implementation:
- signInWithApple: use expo-apple-authentication to get credential, then sign in to Supabase with the Apple ID token
- signOut: sign out of Supabase, clear token from SecureStore
- loadSession: check SecureStore for existing session, validate with Supabase
- On successful auth, store token in expo-secure-store

## Final Checks
- All screens render correctly with the dark blue + gold theme
- Animations are smooth (FadeInUp on messages and cards)
- Empty states look good
- Keyboard handling works on chat screen
- Calendar theming matches the app
- Pull-to-refresh works on memories screen
- The app compiles without errors
```

---

## INTEGRATION TERMINAL — After All 3 Are Done

### Run this AFTER Terminals 1, 2, and 3 complete

**Copy-paste this into Claude Code:**

```
The MindMirror app has been built in two separate projects:
- Backend: `mindmirror-api/` (NestJS)
- Frontend: `mindmirror-app/` (Expo/React Native)

Your job is to integrate them and make sure everything works end-to-end.

## Tasks:

1. **Verify API URLs match**: Check that the frontend's api.ts service URLs match the backend's actual routes. Fix any mismatches.

2. **Auth Flow**: Make sure the Supabase auth flow works:
   - Frontend signs in with Apple → gets Supabase session
   - Supabase JWT is sent in Authorization header to backend
   - Backend validates JWT and extracts user_id
   - Test with a console.log flow if needed

3. **Chat Flow Test**:
   - Verify POST /chat/send request/response format matches what the frontend expects
   - Make sure the message format (id, role, content, created_at) is consistent
   - Verify the typing indicator shows while waiting

4. **Memories Flow Test**:
   - Verify GET /memories returns the right format
   - Check memory extraction is triggered after every 8th message

5. **Journal Flow Test**:
   - Verify GET /journal returns entries with markedDates-compatible format
   - Check POST /journal/generate works
   - Add a "Generate Summary" button somewhere accessible (maybe in the journal screen header) so the user can manually trigger today's summary for the demo

6. **Type Consistency**: Create a shared `types/index.ts` in the frontend that exactly matches the backend DTOs. Make sure both sides agree on:
   - Message shape
   - Memory shape
   - JournalEntry shape
   - API response wrappers

7. **Error Handling**: Add toast-style error messages or alert dialogs for:
   - Network errors
   - Auth token expired
   - AI API failures (show "MindMirror is thinking..." retry option)

8. **Final Polish**:
   - Add a small "Generate Today's Journal" floating button on the Journal tab
   - Make sure the tab bar looks correct on both iOS and Android
   - Verify keyboard avoidance on chat screen works perfectly
   - Test the full flow: Login → Chat → Check Memories → Check Journal
```

---

## Quick Reference: What Each Terminal Touches

| Terminal | Folder | Files Created | Depends On |
|----------|--------|--------------|------------|
| 1 - Backend | `mindmirror-api/` | All NestJS modules, schema SQL, Claude prompts | Nothing |
| 2 - Frontend Shell | `mindmirror-app/` | Project init, theme, components, navigation, store skeletons | Nothing |
| 3 - Frontend Screens | `mindmirror-app/` | Screen implementations, full store logic, API service | Terminal 2 |
| 4 - Integration | Both folders | Glue code, type fixes, error handling, polish | All above |

## Estimated Time
- Terminals 1 + 2 in parallel: ~30-45 min
- Terminal 3: ~30-45 min  
- Integration: ~20-30 min
- **Total: ~1.5-2 hours**