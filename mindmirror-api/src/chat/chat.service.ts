import { Injectable, Logger } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { MemoryService } from '../memory/memory.service.js';

const SYSTEM_PROMPT = `You are MindMirror, a warm, empathetic AI psychologist. You provide a safe, non-judgmental space for people to explore their thoughts and feelings.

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

Always respond conversationally. You're not an AI assistant — you're their psychologist. No bullet points. Just be human.`;

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
    private memoryService: MemoryService,
  ) {}

  async getMessages(userId: string, limit = 50) {
    return this.supabaseService.getMessages(userId, limit);
  }

  async sendMessage(userId: string, content: string, language?: string) {
    // 1. Save user message
    await this.supabaseService.createMessage(userId, 'user', content);

    // 2. Fetch last 50 messages for context
    const recentMessages = await this.supabaseService.getMessages(userId, 50);

    // 3. Fetch all memories for this user
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories yet — this is a new conversation.';

    // 4. Build system prompt with memories injected
    let systemPrompt = SYSTEM_PROMPT.replace('{memories}', memoriesText);

    // 5. Append language instruction if not English
    if (language && language !== 'en') {
      systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}. Always use ${language} language for your responses.`;
    }

    // 6. Format message history for Claude (exclude the last user message since we pass it separately)
    const messageHistory = recentMessages.slice(0, -1).map((m: any) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content as string,
    }));

    // 7. Call Claude API
    const aiResponse = await this.claudeService.chat(
      systemPrompt,
      messageHistory,
      content,
    );

    // 8. Save assistant response
    const savedResponse = await this.supabaseService.createMessage(
      userId,
      'assistant',
      aiResponse,
    );

    // 9. Check message count — if divisible by 8, trigger memory extraction in background
    const messageCount = await this.supabaseService.getMessageCount(userId);
    if (messageCount % 8 === 0) {
      this.triggerMemoryExtraction(userId, recentMessages, memories).catch(
        (err) => this.logger.error('Memory extraction failed', err),
      );
    }

    return savedResponse;
  }

  private async triggerMemoryExtraction(
    userId: string,
    recentMessages: any[],
    existingMemories: any[],
  ) {
    const recentMessagesText = recentMessages
      .map((m: any) => `${m.role}: ${m.content}`)
      .join('\n');

    const existingMemoriesText =
      existingMemories.length > 0
        ? existingMemories
            .map((m: any) => `[${m.id}] ${m.content}`)
            .join('\n')
        : 'None';

    await this.memoryService.extractAndSaveMemories(
      userId,
      recentMessagesText,
      existingMemoriesText,
    );
  }
}
