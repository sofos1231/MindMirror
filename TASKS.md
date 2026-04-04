# Anima — Task Tracker

---

## Session 3 Audit (2026-04-04) — Daily Observation Flow

### What works
- `stores/observationStore.ts` — `loadToday()` logic is correct: SecureStore check, streak calculation, `screenVisible` flag, `dismiss(tellMore)`. Works in isolation.
- `GET /observation/today` and `POST /observation/generate` endpoints respond correctly. Generate is a DB read (intentional — observation is written by chat.service.ts after each message).
- Observation is actually written to `daily_observation` table by `chat.service.ts:186` via unified extraction after every user message. Any user who has chatted will have a row.
- `api.observation` namespace in `services/api.ts` (lines 400–402) is correctly wired.
- `components/atoms/ObservationLine.tsx` is fully built: reads `todaySentence` + `streakDays`, renders italic serif with ghost watermark, returns null if empty. Correctly placed in `index.tsx:564`.
- `chatStore.prefillFromObservation` + `setPrefillFromObservation` exist and are wired to the text input via `useFocusEffect` in `index.tsx:461`.

### What is broken / missing

**1. `loadToday()` is never called (blocker for everything)** ✅ FIXED (Session 4)
- Added `useObservationStore` import and `loadObservation` hook to `app/_layout.tsx`.
- Added `useEffect(() => { loadObservation(); }, [])` in `RootLayout`, runs on mount alongside auth/biometric/calendar effects.
- `ObservationLine` in the chat screen will now receive `todaySentence` for any user with chat history.

**2. `OpeningObservationScreen` component does not exist** ✅ FIXED (Session 5)
- Created `components/opening/OpeningObservationScreen.tsx`.
- Full-screen `#0A0A0A`, Georgia 22px serif, sentence fades in over 600ms, buttons fade in at 700ms.
- Ghost streak watermark (200px, opacity 0.03) shown when `streakDays > 1`.
- "tell me more" calls `dismiss(true)`, "not now" calls `dismiss(false)`.
- Component is not yet mounted — Step 3 mounts it and wires the "tell me more" bridge.

**3. "Tell me more" → chat bridge is missing** ✅ FIXED (Session 5)
- Added `useObservationStore` import + `pendingTellMore`, `todaySentence`, `clearTellMore` selectors to `index.tsx`.
- Added `useEffect([pendingTellMore])` that calls `chatStore.setPrefillFromObservation('Tell me more about: "${todaySentence}"')` then `clearTellMore()` when flag is true.
- Mounted `<OpeningObservationScreen />` in `app/(tabs)/_layout.tsx` as sibling to `<Tabs>`, inside the root View (same position the old HardQuestionOverlay used).

### Session 4 — fix order

1. **Call `loadToday()` on app open** (`app/_layout.tsx`) — one-liner, unblocks ObservationLine immediately.
2. **Build `OpeningObservationScreen`** — reads `screenVisible` + `todaySentence` from store, renders full-screen overlay, "tell me more" / "not now" buttons.
3. **Wire "tell me more" to chat** — on dismiss with `tellMore=true`, call `chatStore.setPrefillFromObservation()` with the sentence, then navigate to NOW tab.
4. **Mount the screen** — render `<OpeningObservationScreen />` in the root or tab layout so it appears above all tabs.

---

## Session 1 Audit (2026-04-04)

### Dead Code Audit

CLAUDE.md declares these features cut: World map, People tab, Shared connections,
Shadow topics, Time capsules, DNA fingerprint, Hard question of the day.

The audit below shows every file that still references each dead module.

---

### Dead Module Reference Table

| Dead module | Frontend files that reference it | Backend files that reference it |
|---|---|---|
| **World map / Places** (`places/`) | `app/(tabs)/world.tsx` (entire route) · `app/(tabs)/you.tsx` (router.push to `/(tabs)/world`) · `app/(tabs)/_layout.tsx` (Tabs.Screen href:null) · `stores/worldStore.ts` (stores `Person[]`, misnamed) · `services/api.ts` (none directly — world route calls people API) | `src/places/places.module.ts` · `src/places/places.controller.ts` · `src/places/places.service.ts` · **`src/chat/chat.module.ts` imports `PlacesModule`** · **`src/chat/chat.service.ts` injects `PlacesService`, calls `this.placesService` on every message** |
| **People tab** (`people/`) | `services/api.ts` (`people.getAll`, `people.getInsights`, `people.getPersonInsights`, `people.updateNotes`, `people.delete`) · `stores/worldStore.ts` (stores `Person[]`) · `app/(tabs)/world.tsx` (renders people list) | `src/people/people.module.ts` · `src/people/people.controller.ts` · `src/people/people.service.ts` · **`src/chat/chat.service.ts` extracts `people` from conversations** · **`src/voice/voice.service.ts` upserts extracted people after transcription** |
| **Shared connections** (`shared/`) | `services/api.ts` (`shared.invite`, `shared.join`, `shared.getConnection`, `shared.deleteConnection`, `shared.setMemoryVisibility`, `shared.setInsightVisibility`, `shared.getObservations`) | `src/shared/shared.module.ts` · `src/shared/shared.controller.ts` · `src/shared/shared.service.ts` |
| **Shadow topics** (`shadow/`) | `app/(tabs)/memories.tsx` (renders `ShadowPill` list, calls `useShadowStore`) · `app/(tabs)/patterns.tsx` (imports `useShadowStore`, renders topic pills) · `stores/shadowStore.ts` · `services/api.ts` (`shadow.getAll`, `shadow.getOne`, `shadow.resolve`) | `src/shadow/shadow.module.ts` · `src/shadow/shadow.controller.ts` · **`src/chat/chat.service.ts` fetches and passes `shadowTopics` to every AI context build** · **`src/proactive/proactive.service.ts` calls `supabaseService.getEligibleShadowTopic` and `recordShadowSurfaced`** · **`src/voice/voice.service.ts` extracts shadow topics from transcriptions** |
| **Time capsules** (`capsule/`) | `app/(tabs)/past.tsx` (capsule card, `api.capsule.getAll()` on load) · `stores/capsuleStore.ts` · `services/api.ts` (`capsule.generate`, `capsule.getAll`) | `src/capsule/capsule.module.ts` · `src/capsule/capsule.controller.ts` · `src/capsule/capsule.service.ts` |
| **DNA fingerprint** (`dna/`) | `app/(tabs)/you.tsx` (DNA row with 30-day lock logic) · `stores/dnaStore.ts` · `services/api.ts` (`dna.generate`) | `src/dna/dna.module.ts` · `src/dna/dna.controller.ts` |
| **Hard question** (`hard-question/`) | `app/(tabs)/hard-question.tsx` (entire route) · `app/(tabs)/_layout.tsx` (imports `useHardQuestionStore`, renders full `HardQuestionOverlay` component — **this runs on every tab switch**) · `stores/hardQuestionStore.ts` · `services/api.ts` (`hardQuestion.today`) | `src/hard-question/hard-question.module.ts` · `src/hard-question/hard-question.controller.ts` · `src/hard-question/hard-question.service.ts` |

---

### Critical Cross-Dependencies

These are **active, kept modules** that import or call dead modules — they cannot be
deleted without first surgically removing the dead code from within them.

| Active module | Dead dependency | How coupled |
|---|---|---|
| `src/chat/chat.module.ts` | `PlacesModule` | Module-level import — `PlacesModule` must be in `imports[]` for `PlacesService` injection to work |
| `src/chat/chat.service.ts` | `PlacesService` (places) | Constructor injection; called inside `extractAndSaveContext()` to save extracted places from every message |
| `src/chat/chat.service.ts` | shadow topics | Fetches `shadowTopics` via `supabaseService` and passes them into every AI context prompt |
| `src/chat/chat.service.ts` | people | Extracts and upserts people from every conversation turn |
| `src/proactive/proactive.service.ts` | shadow topics | Calls `supabaseService.getEligibleShadowTopic()` and `recordShadowSurfaced()` for smart question generation |
| `src/voice/voice.service.ts` | people + shadow | Extracts and upserts both after every voice transcription |

---

### Other observations

- `app/(tabs)/world.tsx` and `stores/worldStore.ts` are named "world" but actually implement
  the **People** feature (`Person[]`). The naming is a holdover from a prior navigation scheme.
- `app/(tabs)/_layout.tsx` contains a fully implemented `HardQuestionOverlay` component
  (not just a hidden route) — it runs on every render of the tab navigator.
- `app/(tabs)/memories.tsx` and `app/(tabs)/patterns.tsx` are not listed as dead in CLAUDE.md
  but both import `useShadowStore` — they will break if shadow is deleted without replacement.
- `CLAUDE.md` is currently **empty** in the repository. The project instructions exist only in
  the Claude Code session config. The file needs to be written.

---

## Session 2 — What to do

### Priority 1: Write CLAUDE.md
The file exists at `/c/Users/Rom/MindMirror/CLAUDE.md` but is empty.
Write the full CLAUDE.md content from the session config into the file so it persists in the repo.

### Priority 2: Delete dead backend modules (safe deletions first)

Delete these NestJS modules from `src/` and remove their registrations from `app.module.ts`.
These have **no cross-dependencies** in kept modules and are safe to remove atomically:

1. `src/shared/` — no kept module imports it
2. `src/capsule/` — no kept module imports it
3. `src/dna/` — no kept module imports it

### Priority 3: Surgically remove dead code from active modules

These require edits inside kept files before the dead module can be deleted:

4. **`src/places/`** — remove `PlacesModule` import from `chat.module.ts`, remove
   `PlacesService` injection and all `this.placesService` calls from `chat.service.ts`,
   then delete `src/places/`.

5. **Shadow topics** — remove shadow topic fetching from `chat.service.ts` context builder,
   remove `getEligibleShadowTopic` / `recordShadowSurfaced` from `proactive.service.ts`,
   remove shadow extraction from `voice.service.ts`, then delete `src/shadow/`.

6. **People extraction** — remove people upsert from `chat.service.ts` and `voice.service.ts`,
   then delete `src/people/`.

7. **`src/hard-question/`** — after deleting the module, also remove the
   `HardQuestionOverlay` component and `useHardQuestionStore` import from
   `app/(tabs)/_layout.tsx`.

### Priority 4: Delete dead frontend files

After backend cleanup:
- Delete `app/(tabs)/world.tsx`, `app/(tabs)/hard-question.tsx`
- Delete `stores/worldStore.ts`, `stores/shadowStore.ts`, `stores/capsuleStore.ts`,
  `stores/dnaStore.ts`, `stores/hardQuestionStore.ts`
- Remove dead `Tabs.Screen` entries (`world`, `hard-question`) from `_layout.tsx`
- Remove dead sections from `app/(tabs)/you.tsx` (world row, DNA row, capsule card)
- Remove dead section from `app/(tabs)/past.tsx` (capsule card)
- Remove shadow sections from `app/(tabs)/memories.tsx` and `app/(tabs)/patterns.tsx`
- Remove dead API namespaces from `services/api.ts`
  (`shared`, `capsule`, `shadow`, `dna`, `people`, `hardQuestion`)
