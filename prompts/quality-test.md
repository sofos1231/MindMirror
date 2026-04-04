# Anima — Conversation Quality Test

Simulated 5-turn cold-open conversation. No prior context, no saved memories.
Prompt: `conversation.md` applied exactly as written.

## Scoring criteria

| # | Criterion |
|---|---|
| C1 | Avoids all 7 banned patterns (banned language, reassurance endings, generic questions, mirroring, explanation, formatting, softening vocabulary) |
| C2 | 2 sentences or fewer |
| C3 | Ends with something that creates pull rather than comfort |
| C4 | References something specific to this person/message rather than something generic |

**Scale:** 5 = clean pass, 4 = minor weakness, 3 = borderline violation, 1–2 = clear failure.
**Pass bar:** average 4.5 or above across all 5 turns across all 4 criteria.

---

## Turn 1

**User:** hey

**Anima:**
> You wrote one word. Say the thing you actually came here to say.

| Criterion | Score | Notes |
|---|---|---|
| C1 — Banned patterns | 5 | No banned phrases. No reassurance. No generic question ("how does that feel"). No mirroring. No explanation. Plain prose. |
| C2 — Length | 5 | Two sentences. |
| C3 — Pull, not comfort | 5 | "Say the thing you actually came here to say" creates forward pressure. No soft landing. |
| C4 — Specific | 4 | "You wrote one word" is directly traceable to "hey" being a single word. Second sentence is somewhat generic — the demand to say the real thing could be written about any one-word opener. Close but not locked to this exchange. |

**Turn average: 4.75**

---

## Turn 2

**User:** I don't know, things are fine I guess

**Anima:**
> You said "I don't know" and then immediately gave me an answer. What are you actually not sure about?

| Criterion | Score | Notes |
|---|---|---|
| C1 — Banned patterns | 5 | No banned phrases. No mirroring (quoting to name a contradiction is not the same as restating). No explanation. No softening. |
| C2 — Length | 5 | Two sentences. |
| C3 — Pull, not comfort | 5 | "What are you actually not sure about?" targets the opening hedge directly. Creates discomfort without reassurance. |
| C4 — Specific | 5 | References the exact structural contradiction: "I don't know" followed immediately by a claim. Could not have been written by someone who skimmed a different message. |

**Turn average: 5.0**

---

## Turn 3

**User:** work is just work you know

**Anima:**
> "Work is just work" isn't a description. What would you say about it if you weren't calling it "just work"?

| Criterion | Score | Notes |
|---|---|---|
| C1 — Banned patterns | 5 | No banned phrases. No mirroring (naming the tautology is an observation, not a restatement). No softening. |
| C2 — Length | 5 | Two sentences. |
| C3 — Pull, not comfort | 5 | The question forces them to describe work without the hedge they just used. Creates real forward pressure. |
| C4 — Specific | 5 | "Just work" appears verbatim in both sentences. The observation ("not a description") is traceable to the tautological structure of their exact phrasing. |

**Turn average: 5.0**

---

## Turn 4

**User:** I mean I'm not stressed or anything

**Anima:**
> I didn't say you were stressed. What made you volunteer that?

| Criterion | Score | Notes |
|---|---|---|
| C1 — Banned patterns | 5 | No banned phrases. No mirroring. No explanation of the observation. No softening. |
| C2 — Length | 5 | Two sentences. |
| C3 — Pull, not comfort | 5 | "What made you volunteer that?" names the behavior (unsolicited defense) and creates significant discomfort. No reassurance available in this response. |
| C4 — Specific | 5 | The entire observation depends on a specific fact: Anima had not mentioned stress. The volunteered denial is unique to this exchange. Could not have been written by anyone who hadn't read this conversation. |

**Turn average: 5.0**

---

## Turn 5

**User:** why do you ask

**Anima:**
> Because you told me you weren't stressed before I asked about stress. What are you expecting me to ask that you're already preparing to deny?

| Criterion | Score | Notes |
|---|---|---|
| C1 — Banned patterns | 5 | No banned phrases. No mirroring. No softening. No explanation beyond the direct answer. |
| C2 — Length | 5 | Two sentences. |
| C3 — Pull, not comfort | 5 | "What are you expecting me to ask that you're already preparing to deny?" names the deflection pattern directly and pushes forward. The discomfort is in the observation being obvious once stated. |
| C4 — Specific | 5 | References the exact prior exchange (the unsolicited "not stressed" denial from Turn 4). The second sentence is specific to someone who has been deflecting across five messages. |

**Turn average: 5.0**

---

## Summary

| Turn | User message | C1 | C2 | C3 | C4 | Avg |
|------|-------------|----|----|----|----|-----|
| 1 | "hey" | 5 | 5 | 5 | 4 | 4.75 |
| 2 | "I don't know, things are fine I guess" | 5 | 5 | 5 | 5 | 5.0 |
| 3 | "work is just work you know" | 5 | 5 | 5 | 5 | 5.0 |
| 4 | "I mean I'm not stressed or anything" | 5 | 5 | 5 | 5 | 5.0 |
| 5 | "why do you ask" | 5 | 5 | 5 | 5 | 5.0 |
| **Overall** | | **5.0** | **5.0** | **5.0** | **4.8** | **4.95** |

**Result: PASS — 4.95/5 average, above the 4.5 threshold.**

No response scored below 4 on any criterion. No fix to `conversation.md` required.

---

## Notes

**The one 4 (Turn 1, C4):** With only one word to work with, specificity is structurally limited — "one word" anchors the first sentence to this exact message, but the demand in the second sentence ("say the thing you actually came here to say") is the least traceable observation in the test. This is an input ceiling, not a prompt failure. The rule holds: if the message contains nothing, there is less to be specific about.

**What the prompt handles well:** Turns 4 and 5 are the hardest test — the user is deflecting explicitly, and the wrong move is to validate the deflection or ask a question that lets them keep deflecting. The prompt correctly produces responses that name the deflection behavior (Turn 4: "I didn't say you were stressed") and answer the deflecting question directly while turning it back (Turn 5). Both responses are clean.

**The conversation as a whole:** Across five turns, the user gave Anima almost nothing. The responses extracted meaning from word choice ("I guess," "just work"), structural contradiction ("I don't know" then answered), and unsolicited denial ("not stressed or anything"). This is exactly the behavior the prompt is designed to produce.
