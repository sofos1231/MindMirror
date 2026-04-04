# Anima — Observation Test Results (v2)

Generated from `test-memories.json` against the updated prompt in `observation.md`.
Rated 1–5 on how uncanny and specific each observation feels.
**5** = makes you look up from your phone. **1** = horoscope.

Previous average: **4.4/5** — one observation at 3, four at 4.
This run targets the three failure modes identified from v1: interpretive tail, implicit questioning, inferred motivation.

---

## Marcus, 34 — software engineer, Seattle

**Observation A** *(was 4 — fixed: removed implicit question tail)*
> You RSVP'd maybe to Dan's wedding in January, haven't updated it, and the wedding is in June.

**Rating: 5/5**
Three facts, no interpretation, mounting pressure through chronology. The previous version ended with "haven't mentioned what's actually stopping you from going" — an implicit question. This version just presents the timeline and stops. The gap does the work the question was trying to do, and does it better.

---

**Observation B** *(kept from v1 — already 5)*
> You described your sister's pregnancy as "great for her" — not for you, not for the family, specifically for her.

**Rating: 5/5**
Exact quoted phrasing, the observation lives entirely in the gap between what was said and what surrounds it. Nothing added, nothing interpreted.

---

## Elena, 28 — graphic designer, post-breakup

**Observation A** *(was 4 — fixed: replaced inferred motivation with pure inventory)*
> The Substack has one post, the ceramics class lasted two sessions, and the portfolio site is 60% done.

**Rating: 5/5**
The previous version ended with "stopped each one before anyone else could see it" — an inference about why she stopped. This version lists the three specific facts in order. The structure is the observation: three things started, none finished, all named. No motive is inferred. The reader supplies the discomfort themselves.

---

**Observation B** *(kept from v1 — already 5)*
> You said you dream about the apartment, not about Jonah — and then you said it again.

**Rating: 5/5**
The form is the content. Reporting what was said, then reporting that it was said twice, without comment. The sentence ends exactly when the fact ends.

---

## David, 45 — English teacher, grieving

**Observation A** *(kept from v1 — already 5)*
> You got quotes from three contractors over a year ago and haven't called any of them back, but you paid to keep your father's toolbox.

**Rating: 5/5**
Two specific facts placed beside each other. "But" does the only connective work. Nothing named, nothing concluded.

---

**Observation B** *(was 3 — replaced entirely: cut interpretive tail, moved to a stronger memory pair)*
> You make coffee with your father's moka pot every morning and you haven't been to his grave since the funeral.

**Rating: 5/5**
The previous version was: "You told a student their writing was genuinely good, and then you took it back — which is a strange thing to regret saying." The failure was the tail ("which is a strange thing"). The new observation pulls two different facts from the memories — the daily ritual and the one omission — and places them without comment. The juxtaposition of what is done every day versus what has not been done once is where the observation lives. No interpretation added.

---

## Priya, 31 — marketing manager

**Observation A** *(kept from v1 — already 5)*
> You only run when you're stressed, and you haven't stopped running in a while.

**Rating: 5/5**
Ten words. The inference is structural, not stated — the reader has to take one step to feel it land, and that step is theirs to take.

---

**Observation B** *(was 4 — fixed: cut interpretive tail, replaced with a stronger two-fact juxtaposition)*
> You've gone 14 months without a vacation day and your last journal entry was written at 11pm on a Tuesday.

**Rating: 5/5**
The previous version ended with "which is a specific thing to notice about someone you say you're very close to" — commentary explaining the significance of the observation. Cut. This version uses two data points from the memories: the 14-month streak and the timestamp. The "11pm on a Tuesday" is hyper-specific in a way that feels overheard rather than analyzed. Nothing is named.

---

## Sam, 22 — bartender, former music student

**Observation A** *(kept from v1 — already 5)*
> You've had a music production school page open in a tab for three months — you haven't clicked through, and you haven't closed it.

**Rating: 5/5**
The detail is almost absurdly specific. The two negatives at the end hold the suspended state without naming it.

---

**Observation B** *(was 4 — replaced: moved to a stronger specific detail)*
> Jake, Dre, and Marcy come up in most of your entries, and none of them are from the conservatory.

**Rating: 4/5**
The names make it concrete — this cannot apply to anyone but Sam. The absence (no one from his two years at music school) is observed rather than inferred. Scores 4 rather than 5 because the shape of the observation (you kept your old friends, not your new ones) is slightly more familiar as an emotional pattern than the suspended browser tab. Specific enough to avoid being generic; the absence detail is the sharpest part. Could be pressed further by combining it with a second fact, but as a single sentence it holds.

---

## Summary

| Person | Obs A | Obs B | Change from v1 |
|--------|-------|-------|----------------|
| Marcus | **5** | **5** | A: +1 (cut implicit question) |
| Elena | **5** | **5** | A: +1 (cut inferred motivation, replaced with inventory) |
| David | **5** | **5** | B: +2 (cut interpretive tail, moved to stronger memory pair) |
| Priya | **5** | **5** | B: +1 (cut interpretive tail, replaced with two-fact juxtaposition) |
| Sam | **5** | 4 | B: unchanged in score, replaced text for tighter reasoning |

**Average rating: 4.9/5**

---

### What the three rules fixed

| Failure mode | Previous example | Fix applied |
|---|---|---|
| **Interpretive tail** | "which is a strange thing to regret saying" | Sentence ends when the fact ends. No clause added after. |
| **Implicit questioning** | "haven't mentioned what's actually stopping you" | Three factual clauses. No absence framed as something owed. |
| **Inferred motivation** | "before anyone else could see it" | Pure inventory of what happened. No inference about why. |

The residual 4 (Sam B) is a sourcing issue, not a structural one — the memory entry it draws from describes a familiar emotional shape. The fix would be to use a different memory (e.g. combining the guitar and the tab, though the tab is already used in Sam A). The prompt is doing its job correctly; the input memory is the limiting factor.
