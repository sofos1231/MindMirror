import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

@Injectable()
export class ClaudeService implements OnModuleInit {
  private client!: Anthropic;
  private readonly model = 'claude-sonnet-4-5-20250929';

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
  ): Promise<string> {
    const allMessages = [
      ...messages,
      { role: 'user' as const, content: userMessage },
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
}
