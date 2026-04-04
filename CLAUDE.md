## Project: Anima

### Real directory structure
- Frontend: mindmirror-app/ (Expo Router)
- Backend: mindmirror-api/ (NestJS, port 3000)
- DB: Supabase (Postgres + Auth, JWT ES256)
- AI: Claude Sonnet via Anthropic API

### What this app is
Anima is NOT a journaling app. Every morning it delivers one
specific, uncanny sentence about the user based on their saved
memories and conversations. Three features only: The Sentence
(daily observation), The Conversation (chat), The Portrait
(weekly third-person psychological description).

### What currently works
- Auth (Supabase JWT)
- Chat UI with Georgia serif AI messages, voice input with retry
- Daily observation generation with memory injection, retry logic, and new-user fallback
- Full-screen opening observation sequence with fade animation
- "Tell me more" auto-sends observation into chat
- "I'll remember this" ghost text after 10 min inactivity
- Weekly portrait generation and display in YOU tab with history
- Life chapters generation and display in PAST tab
- Onboarding — 3 questions that seed first observation
- Return hooks cron job — re-engages inactive users
- Privacy controls — export, forget range, delete everything
- prompts/observation.md, conversation.md, portrait.md, chapters.md all loaded at runtime

### Dead code — fully removed, do not reference
All dead modules have been deleted from the codebase. The following no longer exist anywhere:
- places, people, shared, shadow, capsule, dna, hard-question modules (backend)
- worldStore, shadowStore, capsuleStore, dnaStore, hardQuestionStore (frontend)
- world.tsx, hard-question.tsx tabs

### Active tabs (only these three)
- index.tsx (NOW — conversation)
- past.tsx (PAST — chapters + portrait)
- you.tsx (YOU — memory list)

### Coding rules
- Instructions come as prose, never bullet lists in the prompt
- Complete one task fully before moving to the next
- Never leave a file half-finished or with placeholder comments
- Run existing tests before modifying any file
- Prefer editing existing files over creating new ones
- When scope is unclear, ask before acting
- No premature abstraction — we are pre-launch
