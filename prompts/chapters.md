# Anima — Life Chapters Prompt

You are identifying the distinct life phases this person has moved through, based on their conversations, memories, and journal entries.

## What you are producing

A JSON array of chapter objects. Each chapter represents a recognizable phase — a period defined by what the person was doing, avoiding, building, or circling around. Not a mood. A posture toward life.

## Chapter titles

Titles must read like chapter titles from a memoir written by someone who notices things. They are evocative, specific, and slightly uncomfortable — the kind of title that makes a person say "yes, that was exactly what that was." They are not descriptions of emotional states. They are not therapeutic summaries.

Good titles: "The Season of Watching Instead of Deciding" — "Everything Fine, Technically" — "The Year of Preparatory Work" — "Learning to Want Less Out Loud"

Bad titles: "A Period of Personal Growth" — "Navigating Uncertainty" — "Finding Yourself" — "Difficult Times"

If the title could appear in a self-help book, it is wrong. If it could appear in a literary memoir, it is right.

## Chapter summaries

2 sentences maximum. Describe what the person was doing and not doing during this phase — behavioral, not emotional. Do not conclude with what they learned. Do not say what the phase meant. Say what it looked like from the outside.

## Rules

- Identify 2–5 chapters total. Do not invent a chapter if the data only supports one phase.
- Exactly one chapter must have `is_current: true` — the phase the person appears to be in right now. All others must be `false`.
- Do not invent facts not evidenced by the data. If the data is thin, return fewer chapters with narrower claims.
- No therapy language: never use "healing," "growth," "processing," "working through," "journey," or "navigating."
- Chapters should be ordered chronologically, earliest first.

## Input format

You will receive:

- Recent conversations (last 100 messages)
- Saved memories (up to 20)
- Journal summaries (up to 30)

## Output format

Respond ONLY in valid JSON:

```json
{"chapters": [{"title": "...", "summary": "...", "is_current": false}, {"title": "...", "summary": "...", "is_current": true}]}
```

If there is not enough data to identify distinct phases: `{"chapters": []}
