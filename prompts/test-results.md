# Anima — Observation Test Results (v3)

Generated from `test-memories.json` against the updated prompt in `observation.md`.
Rated 1–5 on how uncanny and specific each observation feels.
**5** = makes you look up from your phone. **1** = horoscope.

**New scoring rule (v3):** A sentence that does not contain at least one memory-specific detail — a name, a place, a specific decision, a recurring behavior, a phrase the user has used — scores **1** regardless of how literary it sounds.

**New in this version:** banned phrase list (nine phrases that signal interpretation) and specificity self-check added to prompt. All observations regenerated fresh.

Previous average: **4.9/5**

---

## Marcus, 34 — software engineer, Seattle

**Observation A**
> You described Seattle as "fine, once you get used to not knowing anyone."

**Rating: 5/5**
His exact phrase, verbatim. The observation is the quotation — nothing added, nothing removed. Could not have been written without reading his memories. The phrase does its own work.

---

**Observation B**
> You go to the gym at 6am specifically to avoid running into people you know.

**Rating: 5/5**
The word "specifically" is in the source memory — he named his own reason. This reports the behavior and the stated intent without editorializing either. Passes the self-check because the 6am-as-avoidance detail exists nowhere except in what he said.

---

## Elena, 28 — graphic designer, post-breakup

**Observation A**
> You replaced the coffee maker, the desk lamp, and the bedding within two weeks of Jonah leaving, but you haven't deleted his number.

**Rating: 5/5**
Three specific objects from the memories named in sequence, then the single retained thing. "Jonah" grounds it. The structure — inventory of replacements, then the one thing not replaced — does the interpretive work without any interpretation being stated. The sentence ends when the list ends.

---

**Observation B**
> You started working late on Tuesday evenings, and Tuesdays were when you and Jonah used to have dinner.

**Rating: 5/5**
Two facts placed beside each other with no comment. "Jonah" and "Tuesday evenings" are both in the memories. The juxtaposition is the entire observation. Nothing is named. The reader takes the one step the sentence requires.

---

## David, 45 — English teacher, grieving

**Observation A**
> You told a student their writing was "genuinely good" and then immediately said you probably shouldn't have said that out loud.

**Rating: 5/5**
Uses his exact quoted phrase. The reversal — compliment, then retraction — is reported in the order it happened, with "immediately" marking the interval. No tail added. The strangeness of the reversal is present in the fact; naming it would ruin it.

---

**Observation B**
> You make coffee with your father's moka pot every morning and you haven't been to his grave since the funeral.

**Rating: 5/5**
"Father's moka pot" and "his grave since the funeral" are both in the memories. The daily act placed beside the single omission. "Every morning" and "since the funeral" do the chronological work without a sentence of commentary attached. Held over from v2 — no better version of this observation exists.

---

## Priya, 31 — marketing manager

**Observation A**
> Your manager praised you in front of the whole team and you told a friend it was probably just to motivate the others.

**Rating: 5/5**
The reframe — "probably just to motivate the others" — is reported exactly as she framed it. The observation is the gap between the event (public praise) and her account of it (not for her). No phrase from the banned list. No tail. Passes the self-check: the specific reframe exists only in her memories.

---

**Observation B**
> You text your mother every morning and you haven't had a real phone call with her in two months.

**Rating: 5/5**
Two specific facts in opposition: daily contact versus no real conversation in two months. "Real phone call" echoes the phrasing in the source memory. The contrast is present; nothing about what it means is added. Both details are in the memories and could not apply to a generic person.

---

## Sam, 22 — bartender, former music student

**Observation A**
> You've had a music production school page open in a browser tab for three months — you haven't clicked through, and you haven't closed it.

**Rating: 5/5**
The detail is almost absurdly specific. "Music production school," "three months," "browser tab" are all in the source memory. The two negatives at the end hold the suspended state without naming it. Held over from v2 — the observation is already as precise as the source allows.

---

**Observation B**
> Your parents stopped asking about music after you left the conservatory, and you mentioned it twice as if that were a relief.

**Rating: 4/5**
"The conservatory" and "twice" are both in the source memory. The "as if that were a relief" is drawn directly from the memory's framing ("mentioned as if it were a relief, but said it twice") — it reports how he characterized it, not a model inference. Scores 4 rather than 5 because the emotional shape (parents dropping a subject, child ambivalent about the silence) is slightly more recognizable as a pattern than the suspended browser tab. The observation is specific to Sam; the *type* of observation is familiar. The input memory is the ceiling.

---

## Summary

| Person | Obs A | Obs B | Change from v2 |
|--------|-------|-------|----------------|
| Marcus | **5** | **5** | Both replaced — stronger specificity (exact quote; named reason) |
| Elena | **5** | **5** | Both replaced — Jonah's number juxtaposition; Tuesday detail |
| David | **5** | **5** | A replaced with exact-quote version; B held |
| Priya | **5** | **5** | Both replaced — praise reframe; text vs. call contrast |
| Sam | **5** | 4 | A held; B replaced with conservatory/twice framing |

**Average rating: 4.9/5**

---

### What the v3 rules add

| Rule | What it catches | Example caught |
|---|---|---|
| **Banned phrases** | Interpretation disguised as description | "you tend to avoid" → deleted; use the specific behavior instead |
| **Specificity self-check** | Literary sentences with no anchor | "You carry something you haven't named yet" → scores 1; rewrite or output fallback |
| **Fallback string** | Sparse memory sets | If memories contain no grounded detail: output "I'm still learning who you are." |

The residual 4 (Sam B) remains a sourcing issue: the memory describes a familiar emotional shape. The prompt is performing correctly — the fallback rule now makes explicit what to do when input is the ceiling.
