import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

@Injectable()
export class ClaudeService implements OnModuleInit {
  private client!: Anthropic;
  private readonly model = 'claude-sonnet-4-6';

  private parseJsonResponse(text: string): any {
    const cleaned = text.replace(/^```(?:json)?\s*\n?/m, '').replace(/\n?```\s*$/m, '');
    return JSON.parse(cleaned);
  }

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.client = new Anthropic({
      apiKey: this.configService.getOrThrow<string>('ANTHROPIC_API_KEY'),
    });
  }

  async chat(
    systemPrompt: string,
    messages: { role: 'user' | 'assistant'; content: string }[],
    userMessage: string,
    image?: { base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' },
  ): Promise<string> {
    let lastContent: string | Anthropic.ContentBlockParam[];
    if (image) {
      const blocks: Anthropic.ContentBlockParam[] = [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: image.mimeType,
            data: image.base64,
          },
        },
        // Always include a text block — Claude requires at least one text block with an image
        {
          type: 'text',
          text: userMessage && userMessage.trim().length > 0
            ? userMessage
            : 'I shared this photo with you.',
        },
      ];
      lastContent = blocks;
    } else {
      lastContent = userMessage;
    }

    const allMessages: Anthropic.MessageParam[] = [
      ...messages,
      { role: 'user' as const, content: lastContent },
    ];

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: allMessages,
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return block.text;
    }
    return '';
  }

  /** Stream tokens from Claude as an async iterable of text chunks. */
  async *chatStream(
    systemPrompt: string,
    messages: { role: 'user' | 'assistant'; content: string }[],
    userMessage: string,
    image?: { base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' },
  ): AsyncIterable<string> {
    let lastContent: string | Anthropic.ContentBlockParam[];
    if (image) {
      lastContent = [
        { type: 'image', source: { type: 'base64', media_type: image.mimeType, data: image.base64 } },
        { type: 'text', text: userMessage?.trim() || 'I shared this photo with you.' },
      ];
    } else {
      lastContent = userMessage;
    }

    const allMessages: Anthropic.MessageParam[] = [
      ...messages,
      { role: 'user' as const, content: lastContent },
    ];

    const stream = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: allMessages,
      stream: true,
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield event.delta.text;
      }
    }
  }

  async extractMemories(
    recentMessages: string,
    existingMemories: string,
  ): Promise<{
    new_memories: string[];
    updated_memories: { id: string; updated_content: string }[];
  }> {
    const prompt = `Analyze this therapy conversation to extract key observations about the client.

Recent messages:
${recentMessages}

Existing memories:
${existingMemories}

Identify NEW insights not already captured. Each memory: 1-2 concise sentences.
Focus on: personality traits, recurring patterns, relationships, triggers, coping mechanisms, goals, fears, values, life situations.
Do NOT repeat existing memories.

Respond ONLY in valid JSON:
{"new_memories": ["memory 1", "memory 2"], "updated_memories": [{"id": "existing_id", "updated_content": "refined text"}]}
If nothing new: {"new_memories": [], "updated_memories": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { new_memories: [], updated_memories: [] };
  }

  async extractCandidateMemory(
    messageContent: string,
    memoriesContext: string,
  ): Promise<{ candidate: string; confidence: number } | null> {
    const prompt = `You are analyzing a single message from a therapy session. Determine if it contains a meaningful insight about the person worth remembering long-term.

Message: "${messageContent}"

Already known: ${memoriesContext}

If this message contains something worth remembering (a value, pattern, relationship, trigger, goal, fear, or significant life detail), respond with JSON:
{"candidate": "concise 1-sentence memory", "confidence": 0.85}

If nothing memorable, respond:
{"candidate": null, "confidence": 0}

Respond ONLY in valid JSON.`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      if (parsed.candidate && parsed.confidence > 0.4) {
        return { candidate: parsed.candidate, confidence: parsed.confidence };
      }
    }
    return null;
  }

  async generateReturnHook(
    recentMessages: { role: string; content: string }[],
  ): Promise<{ topic: string }> {
    const convo = recentMessages.slice(-10).map((m) => `${m.role}: ${m.content}`).join('\n');
    const prompt = `Based on this recent therapy conversation, identify one open emotional thread that the person might want to continue exploring next time.

Conversation:
${convo}

Respond ONLY in valid JSON:
{"topic": "One sentence that gently references the unresolved thread, written as a question or reflection the person can return to."}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { topic: '' };
  }

  async generateDailySentence(
    messages: { role: string; content: string }[],
    memories: string,
    style: 'plain' | 'poetic' | 'cinematic' = 'plain',
  ): Promise<{ sentence: string }> {
    const convo = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
    const styleGuide =
      style === 'poetic'
        ? 'Write it as a poetic, evocative single line.'
        : style === 'cinematic'
        ? 'Write it as a cinematic scene-setting line, like the opening of a film.'
        : 'Write it as a clear, honest, plain-spoken sentence.';

    const prompt = `Summarize today's emotional state in exactly one sentence for the person's journal.

Today's conversation:
${convo}

Known context:
${memories}

Style: ${styleGuide}

Respond ONLY in valid JSON:
{"sentence": "Your one sentence here."}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { sentence: '' };
  }

  async generateInsights(
    messages: { role: string; content: string }[],
    memories: string,
  ): Promise<Array<{
    trigger: string;
    pattern: string;
    cost: string;
    experiment: string;
    confidence: number;
    evidence_snippets: string[];
  }>> {
    const convo = messages.slice(-30).map((m) => `${m.role}: ${m.content}`).join('\n');
    const prompt = `Analyze this therapy conversation and memories to identify behavioral and emotional patterns.

Conversation:
${convo}

Known memories:
${memories}

Identify 1-3 significant patterns. For each, identify: what triggers it, what pattern it creates, what it costs the person, and a small experiment they could try.

Respond ONLY in valid JSON:
{"insights": [{"trigger": "...", "pattern": "...", "cost": "...", "experiment": "...", "confidence": 0.8, "evidence_snippets": ["quote from conversation"]}]}
If no clear patterns: {"insights": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.insights ?? [];
    }
    return [];
  }

  async generateWeeklyLetter(
    messages: { role: string; content: string }[],
    memories: string,
  ): Promise<{ letter: string }> {
    const convo = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
    const prompt = `Write a warm, personal weekly reflection letter from the perspective of the person's therapist (Anima). This is their Mirror Moment — a private weekly letter summarizing their emotional journey this week.

This week's conversations:
${convo}

Known context about this person:
${memories}

Write 3-5 paragraphs. Second-person ("You"). Warm, insightful, honest. Notice what shifted, what persisted, what's worth celebrating. End with one gentle question or encouragement for the week ahead.

Respond ONLY in valid JSON:
{"letter": "Dear you,\\n\\n[letter content]"}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { letter: '' };
  }

  async generateSmartDailyQuestion(
    recentMessages: { role: string; content: string }[],
    memories: string,
    daysSinceLastConversation: number,
    shadowTopic?: string,
    shadowMentionCount?: number,
  ): Promise<{ question: string }> {
    const convo = recentMessages.slice(-20).map((m) => `${m.role}: ${m.content}`).join('\n');
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const shadowInstruction = shadowTopic
      ? `\n\nSHADOW TOPIC — PRIORITY: The person has mentioned "${shadowTopic}" ${shadowMentionCount ?? 'multiple'} times without ever resolving it. Surface this gently in your question. Example format: "You've brought up [topic] ${shadowMentionCount ?? 'several'} times. You never finish the thought. What happens when you try?"`
      : '';

    const prompt = `You are Anima, a warm AI companion. Generate ONE proactive check-in question for a daily notification.${shadowInstruction}

Recent conversations (last 7 days):
${convo || 'No recent conversations.'}

Known memories about this person:
${memories}

Today: ${today}. Days since last conversation: ${daysSinceLastConversation}.

Rules:
- NEVER ask generic questions like "How are you feeling?" or "How was your day?"
- Reference something SPECIFIC from recent conversations or memories when possible
- Be genuinely curious, not performatively caring
- If they haven't talked recently, gently acknowledge the gap
- Maximum 2 sentences. Conversational, not clinical.

Good examples:
"You haven't mentioned the project in 9 days. Still thinking about quitting?"
"Last Sunday you seemed anxious. How does this Sunday feel different?"
"You talked a lot about your sister last week. Have things settled down?"

Respond ONLY in valid JSON:
{"question": "Your question here."}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { question: "What's been on your mind lately?" };
  }

  /**
   * Phase 8 (v2 UI) — generates relationship observations from both partners' shared data.
   * Stub — not called yet. Will be wired when the Shared Anima UI is built.
   */
  async generateSharedObservations(
    userASharedMemories: string[],
    userBSharedMemories: string[],
    userASharedInsights: string[],
    userBSharedInsights: string[],
  ): Promise<Array<{ observation: string; theme: string }>> {
    if (
      userASharedMemories.length === 0 &&
      userBSharedMemories.length === 0
    ) return [];

    const aContext = [
      ...userASharedMemories.map((m) => `memory: ${m}`),
      ...userASharedInsights.map((i) => `pattern: ${i}`),
    ].join('\n');

    const bContext = [
      ...userBSharedMemories.map((m) => `memory: ${m}`),
      ...userBSharedInsights.map((i) => `pattern: ${i}`),
    ].join('\n');

    const prompt = `Two people have shared these observations about themselves with each other. Generate 2-4 relationship dynamics — things the AI notices about how they relate, complement, or contrast. No raw data revealed. Only meta-observations.

Person A:
${aContext || 'No shared data yet.'}

Person B:
${bContext || 'No shared data yet.'}

Rules:
- Never quote or reveal specific memory/insight content
- Observe patterns, not facts
- Warm, non-clinical
- Short sentences

Good examples:
"Both of you mention the future often. One sounds excited. One sounds scared."
"You both tend to carry things alone before asking for help."

Respond ONLY in valid JSON:
{"observations": [{"observation": "...", "theme": "future / trust / communication / etc"}]}
If not enough shared data: {"observations": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.observations ?? [];
    }
    return [];
  }

  async generateHardQuestion(
    messages: { role: string; content: string }[],
    shadowTopics: Array<{ topic: string; mention_count: number }>,
  ): Promise<{ question: string }> {
    const recentConvo = messages.slice(-30).map((m) => `${m.role}: ${m.content}`).join('\n');
    const shadows =
      shadowTopics.length > 0
        ? shadowTopics.map((t) => `- "${t.topic}" (mentioned ${t.mention_count}x)`).join('\n')
        : 'None identified yet.';

    const prompt = `Generate ONE question for this person. It should be the question they are avoiding. Not therapeutic. Not gentle. True. Under 25 words. Second person. No preamble. Just the question.

Topics this person keeps circling without resolution:
${shadows}

Recent emotional patterns (last 30 messages):
${recentConvo}

Respond ONLY in valid JSON:
{"question": "Your question here?"}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 128,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { question: '' };
  }

  async generateTimeCapsuleLetter(
    messages: { role: string; content: string }[],
    memories: string,
    dnaSections?: {
      mostThemselves?: string;
      fearAvoidance?: string;
      recurringTheme?: string;
      wantsMostAsksLeast?: string;
      whoTheyAre?: string;
    },
  ): Promise<{ letter: string }> {
    const convo = messages.slice(-50).map((m) => `${m.role}: ${m.content}`).join('\n');
    const dnaContext = dnaSections
      ? `\n\nEmotional DNA (what we know about this person right now):\n- Most themselves: ${dnaSections.mostThemselves}\n- Fear/avoidance: ${dnaSections.fearAvoidance}\n- Recurring theme: ${dnaSections.recurringTheme}\n- Wants most, asks least: ${dnaSections.wantsMostAsksLeast}\n- Who they are now: ${dnaSections.whoTheyAre}`
      : '';

    const prompt = `Write a warm, honest letter from this person to their future self. Reference what they're going through right now. What would they want to remember? What do they need to hear then that they can't hear now? 300 words max. No advice. Just truth. Write in first person ("Dear future me," or "Hey,"). Make it feel like a real letter, not a summary.

Recent conversations:
${convo}

What is known about this person:
${memories}${dnaContext}

Respond ONLY in valid JSON:
{"letter": "Dear future me,\\n\\n[letter content]"}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { letter: '' };
  }

  async extractShadowTopics(
    messageContent: string,
    existingShadowTopics: Array<{ id: string; topic: string }>,
  ): Promise<Array<{ existing_id: string | null; topic: string; deflected: boolean; excerpt: string }>> {
    const existingList =
      existingShadowTopics.length > 0
        ? existingShadowTopics.map((t) => `- id: ${t.id}, topic: "${t.topic}"`).join('\n')
        : 'None yet.';

    const prompt = `Analyze this message for emotional avoidance patterns.

Message: "${messageContent}"

Existing tracked shadow topics for this user:
${existingList}

Identify any topic that:
1. Was started but not finished — the person trailed off, changed subject, or gave a non-answer
2. Was explicitly deflected — "I don't want to talk about it", "it's fine", "never mind"
3. Matches an existing shadow topic (mentioning the same unresolved theme again)

For each detection, determine if the user deflected (true) or just mentioned without resolving (false).

Respond ONLY in valid JSON:
{"detections": [{"existing_id": "uuid-or-null", "topic": "short topic label", "deflected": false, "excerpt": "max 20 word quote"}]}
If nothing detected: {"detections": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.detections ?? [];
    }
    return [];
  }

  async generateEmotionalDNA(
    messages: { role: string; content: string }[],
    memories: string,
  ): Promise<{
    mostThemselves: string;
    fearAvoidance: string;
    recurringTheme: string;
    wantsMostAsksLeast: string;
    whoTheyAre: string;
  }> {
    const convo = messages
      .slice(-200)
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const prompt = `Based on everything this person has shared, write their Emotional DNA. Structure it as:
1. When they are most themselves
2. What activates their fear or avoidance
3. The recurring theme they never name directly
4. What they want most but ask for least
5. One sentence that captures who they are right now

Write in second person (you), warm, non-clinical. Each section: 1-3 sentences. Total 200 words maximum. This is not therapy. It is a mirror.

All conversations:
${convo}

Known memories:
${memories}

Respond ONLY in valid JSON:
{
  "mostThemselves": "...",
  "fearAvoidance": "...",
  "recurringTheme": "...",
  "wantsMostAsksLeast": "...",
  "whoTheyAre": "One sentence."
}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return {
      mostThemselves: '',
      fearAvoidance: '',
      recurringTheme: '',
      wantsMostAsksLeast: '',
      whoTheyAre: '',
    };
  }

  async extractPeople(
    messageContent: string,
  ): Promise<Array<{ name: string; sentiment: 'positive' | 'neutral' | 'tense' | 'avoided'; excerpt: string }>> {
    const prompt = `Analyze this message and extract any real people mentioned by name (not the user, not "I", not "me").

Message: "${messageContent}"

For each person found, identify:
- Their name (first name or nickname as used)
- The emotional tone when they were mentioned: positive (warmth, love, excitement, gratitude), neutral (matter-of-fact), tense (conflict, stress, frustration, worry), or avoided (mentioned then dropped, "I don't want to talk about it")
- A short excerpt (max 15 words) from the message that mentions them

Respond ONLY in valid JSON:
{"people": [{"name": "Sara", "sentiment": "positive", "excerpt": "Sara always makes me feel better"}]}
If no named people: {"people": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.people ?? [];
    }
    return [];
  }

  async generateRelationshipInsights(
    people: Array<{ name: string; mention_count: number; sentiment_history: any[]; last_mentioned_at: string }>,
  ): Promise<string[]> {
    if (people.length === 0) return [];

    const summary = people.map((p) => {
      const avgSentiment = p.sentiment_history.length > 0
        ? (() => {
            const counts = { positive: 0, neutral: 0, tense: 0, avoided: 0 };
            p.sentiment_history.forEach((s: any) => { counts[s.sentiment as keyof typeof counts] = (counts[s.sentiment as keyof typeof counts] ?? 0) + 1; });
            return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral';
          })()
        : 'neutral';
      const daysSince = Math.floor((Date.now() - new Date(p.last_mentioned_at).getTime()) / 86400000);
      return `${p.name}: mentioned ${p.mention_count} times, predominant sentiment: ${avgSentiment}, last mentioned: ${daysSince} days ago`;
    }).join('\n');

    const prompt = `Based on this person's relationship patterns, generate 2-4 insightful observations. Be specific, warm, and psychologically astute.

Relationship data:
${summary}

Good examples:
"You light up whenever Sara comes up in conversation."
"You've mentioned your father less in the past month — something may have shifted."
"Maya hasn't come up in 6 weeks. You used to talk about her often."
"There's a pattern of tension when you discuss work colleagues."

Generate observations that feel genuinely perceptive, not generic. Short sentences.

Respond ONLY in valid JSON:
{"insights": ["observation 1", "observation 2"]}
If not enough data for meaningful insights: {"insights": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.insights ?? [];
    }
    return [];
  }

  async generatePersonInsights(
    person: { name: string; mention_count: number; sentiment_history: any[]; last_mentioned_at: string; user_notes?: string },
  ): Promise<string[]> {
    const counts = { positive: 0, neutral: 0, tense: 0, avoided: 0 };
    person.sentiment_history.forEach((s: any) => {
      counts[s.sentiment as keyof typeof counts] = (counts[s.sentiment as keyof typeof counts] ?? 0) + 1;
    });
    const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral';
    const daysSince = Math.floor((Date.now() - new Date(person.last_mentioned_at).getTime()) / 86400000);
    const notes = person.user_notes?.trim() ? `\nUser notes: "${person.user_notes}"` : '';

    const prompt = `Generate 2 short, perceptive insights about the user's relationship with ${person.name}.

Data: mentioned ${person.mention_count} times, predominant tone: ${dominant}, last mentioned: ${daysSince} days ago${notes}

Write in second-person, present tense. Be specific and psychologically astute, not generic.
Examples:
"You light up whenever ${person.name} comes up."
"Something shifted with ${person.name} — the tone has been different lately."

Respond ONLY in valid JSON:
{"insights": ["insight 1", "insight 2"]}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return (parsed.insights ?? []).slice(0, 2);
    }
    return [];
  }

  async generateJournalEntry(
    todaysMessages: string,
    memories: string,
    language?: string,
  ): Promise<{ mood: string; key_topics: string[]; summary: string }> {
    const languageInstruction =
      language && language !== 'en'
        ? `\n\nIMPORTANT: Write the mood, key_topics, and summary values in ${language}. The JSON keys must remain in English.`
        : '';

    const prompt = `Summarize today's therapy session for the client's personal journal.

Today's conversation:
${todaysMessages}

Known memories about this person:
${memories}

Write a warm, reflective journal entry. Respond ONLY in valid JSON:
{
  "mood": "one or two words describing their emotional state",
  "key_topics": ["topic1", "topic2", "topic3"],
  "summary": "A 3-5 sentence narrative in second person (You talked about..., You seemed to feel...). Make it personal, insightful, warm — like reading a therapist's session notes written FOR the client."
}${languageInstruction}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { mood: 'unknown', key_topics: [], summary: '' };
  }

  async unifiedExtract(
    recentMessages: { role: string; content: string }[],
    existingMemories: string,
    existingShadowTopics: Array<{ id: string; topic: string }> = [],
  ): Promise<{
    memories: string[];
    people: Array<{ name: string; emotional_tone: 'positive' | 'neutral' | 'tense' | 'avoided' }>;
    places: Array<{ name: string; emotional_context: string }>;
    shadow_topics: string[];
    emotional_state: string;
    observation: string;
  }> {
    const convo = recentMessages.slice(-10).map((m) => `${m.role}: ${m.content}`).join('\n');
    const shadowList = existingShadowTopics.length > 0
      ? existingShadowTopics.map((t) => `- id:${t.id} topic:"${t.topic}"`).join('\n')
      : 'None yet.';

    const prompt = `You are analyzing a conversation to extract structured understanding of this person.

Existing memories about them:
${existingMemories || 'None yet.'}

Existing tracked shadow topics:
${shadowList}

Recent conversation:
${convo}

Extract the following and return as JSON:

memories[]:
  Short facts about the person. Lowercase,
  first person conversational tone.
  Max 12 words each.
  Only NEW facts not already in existing memories.

people[]:
  Names of people mentioned +
  emotional_tone: positive | neutral | tense | avoided

places[]:
  Any specific location mentioned — city, country, neighborhood,
  building, landmark, or region. Use the name exactly as the
  user said it (e.g. "my old apartment", "Tokyo", "the park near work").
  emotional_context: one brief phrase describing the feeling
  around this place (e.g. "misses it", "anxious about going",
  "formative years", "happy memories", "avoids mentioning").
  IMPORTANT: Never include coordinates or any geographic data.
  Only the place name as spoken.

shadow_topics[]:
  Any topic started but not finished,
  mentioned repeatedly without resolution,
  or visibly deflected from.

emotional_state:
  One word capturing the overall tone
  of this conversation.

observation:
  One lowercase sentence (max 12 words)
  that could open the next session.
  An insight, not a question.

Return ONLY valid JSON. No explanation.
{
  "memories": ["fact 1", "fact 2"],
  "people": [{"name": "Sara", "emotional_tone": "positive"}],
  "places": [{"name": "Barcelona", "emotional_context": "misses it"}],
  "shadow_topics": ["topic that was deflected"],
  "emotional_state": "anxious",
  "observation": "she keeps returning to the same corner of the room"
}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return {
        memories: Array.isArray(parsed.memories) ? parsed.memories : [],
        people: Array.isArray(parsed.people) ? parsed.people : [],
        places: Array.isArray(parsed.places) ? parsed.places : [],
        shadow_topics: Array.isArray(parsed.shadow_topics) ? parsed.shadow_topics : [],
        emotional_state: typeof parsed.emotional_state === 'string' ? parsed.emotional_state : 'neutral',
        observation: typeof parsed.observation === 'string' ? parsed.observation : '',
      };
    }
    return { memories: [], people: [], places: [], shadow_topics: [], emotional_state: 'neutral', observation: '' };
  }

  async generatePortrait(
    messages: { role: string; content: string }[],
    memories: string,
  ): Promise<{ portrait: string }> {
    const convo = messages.slice(-50).map((m) => `${m.role}: ${m.content}`).join('\n');
    const prompt = `Write a 3-4 sentence psychological portrait of this person as seen by their AI companion Anima. Third person. Intimate, specific, honest. This is how Anima sees them right now — not a summary, but a portrait. Like a paragraph from a novel about them.

Recent conversations:
${convo || 'No recent conversations.'}

What is known about this person:
${memories || 'Nothing remembered yet.'}

Rules:
- Third person ("She...", "He...", "They...")
- Specific — reference actual themes, patterns, words from their conversations
- Not clinical. Not therapeutic. Like a close friend who notices deeply.
- 3-4 sentences. Each sentence a complete thought.
- Present tense.
- Example: "She plans everything and trusts almost nothing. The future is a spreadsheet and the present is something she's always almost in. She knows this about herself, which is why she keeps asking the same question in different clothes."

Respond ONLY in valid JSON:
{"portrait": "Your portrait here."}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      return this.parseJsonResponse(block.text);
    }
    return { portrait: '' };
  }

  async generateChapters(
    messages: { role: string; content: string }[],
    memories: string,
    journalSummaries: string[],
  ): Promise<Array<{ title: string; summary: string; is_current: boolean }>> {
    const convo = messages.slice(-100).map((m) => `${m.role}: ${m.content}`).join('\n');
    const journals = journalSummaries.slice(-30).join('\n');

    const prompt = `Identify the distinct life chapters this person has been through based on their conversations, memories, and journal entries. Name each chapter like a book chapter — evocative, specific, true.

Conversations:
${convo || 'None.'}

Memories:
${memories || 'None.'}

Journal summaries:
${journals || 'None.'}

Rules:
- 1-4 chapters total
- Titles: short (3-6 words), poetic, specific to THIS person (e.g., "The Year of Almost", "Building Something Quietly")
- Summary: 1-2 sentences — what defined this phase
- Mark the most recent chapter as current (is_current: true), all others false
- If there's only one phase visible, return one chapter
- Do NOT invent things not evidenced by the data

Respond ONLY in valid JSON:
{"chapters": [{"title": "...", "summary": "...", "is_current": false}, {"title": "...", "summary": "...", "is_current": true}]}
If not enough data: {"chapters": []}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 768,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return parsed.chapters ?? [];
    }
    return [];
  }

  async generateSessionSummary(
    messages: { role: string; content: string }[],
  ): Promise<{ summary: string; title: string }> {
    const convo = messages.map((m) => `${m.role}: ${m.content}`).join('\n');

    const prompt = `Summarize this therapy/journaling session.

Conversation:
${convo}

Write:
1. summary — 2-3 sentences describing what was discussed and how the person seemed. Third person, warm, observational. Focus on emotional texture, not just topics.
2. title — 2-3 words, lowercase, poetic and specific. Evocative, not generic. (e.g., "the quiet shift", "about his father", "something unfinished", "learning to leave")

Return ONLY valid JSON: {"summary": "...", "title": "..."}`;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = response.content[0];
    if (block && block.type === 'text') {
      const parsed = this.parseJsonResponse(block.text);
      return {
        summary: parsed.summary ?? '',
        title: parsed.title ?? '',
      };
    }
    return { summary: '', title: '' };
  }
}
