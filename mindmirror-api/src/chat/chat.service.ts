import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

const LANGUAGE_NAMES: Record<string, string> = {
  he: 'Hebrew', ar: 'Arabic', en: 'English', fr: 'French',
  de: 'German', es: 'Spanish', ru: 'Russian', pt: 'Portuguese',
  zh: 'Chinese', ja: 'Japanese', ko: 'Korean', it: 'Italian',
};

function languageName(code: string): string {
  return LANGUAGE_NAMES[code] ?? code;
}

const CONVERSATION_PROMPT = readFileSync(
  resolve(process.cwd(), '../prompts/conversation.md'),
  'utf-8',
);

// Topic categories for absence detection
const TOPIC_KEYWORDS: Record<string, string[]> = {
  family:         ['family', 'parent', 'mom', 'dad', 'mother', 'father', 'brother', 'sister', 'sibling', 'son', 'daughter', 'child', 'grandparent', 'aunt', 'uncle', 'cousin', 'wife', 'husband', 'spouse'],
  work:           ['work', 'job', 'career', 'boss', 'colleague', 'office', 'company', 'project', 'salary', 'profession'],
  relationships:  ['relationship', 'partner', 'friend', 'friendship', 'love', 'dating', 'marriage', 'divorce', 'breakup', 'lonely'],
  health:         ['health', 'sick', 'ill', 'doctor', 'medical', 'therapy', 'therapist', 'anxiety', 'depression', 'pain', 'sleep', 'exercise'],
  money:          ['money', 'financial', 'debt', 'loan', 'rent', 'mortgage', 'afford', 'salary', 'income', 'savings', 'broke'],
  'future plans': ['future', 'plan', 'goal', 'dream', 'aspire', 'hope', 'someday', 'eventually', 'next year'],
  'the past':     ['past', 'childhood', 'used to', 'remember', 'grew up', 'back then', 'years ago', 'regret'],
};


// Claude supports these mime types for vision
const SUPPORTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

function normalizeMimeType(mimeType: string): 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' {
  const lower = mimeType.toLowerCase();
  if (lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'image/heic' || lower === 'image/heif') return 'image/jpeg';
  if (SUPPORTED_MIME_TYPES.includes(lower)) return lower as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
  return 'image/jpeg';
}

type StreamEvent =
  | { type: 'token'; token: string }
  | { type: 'done'; messageId: string; candidate?: { candidate: string; confidence: number } }
  | { type: 'error'; message: string };

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  // ── Shared context builder ─────────────────────────────────────────────────

  private async buildSendContext(
    userId: string,
    content: string,
    language?: string,
    imageBase64?: string,
    imageMimeType?: string,
  ) {
    const hasImage = !!(imageBase64 && imageMimeType);

    let imageUrl: string | undefined;
    if (hasImage) {
      try {
        imageUrl = await this.supabaseService.uploadImage(userId, imageBase64!, imageMimeType!);
      } catch (err: any) {
        this.logger.error(`Image upload failed (continuing): ${err?.message}`);
      }
    }

    await this.supabaseService.ensureProfile(userId);
    await this.supabaseService.createMessage(userId, 'user', content ?? '', imageUrl);

    const todayDate = new Date().toISOString().split('T')[0]!;
    const recentMessages = await this.supabaseService.getMessagesByDate(userId, todayDate);

    let memories: any[] = [];
    let sessionSummaries: string[] = [];
    let dailyObs: any = null;
    try {
      [memories, sessionSummaries, dailyObs] = await Promise.all([
        this.supabaseService.getMemories(userId).catch(() => [] as any[]),
        this.supabaseService.getLastConversationSummaries(userId, 3).catch(() => [] as string[]),
        this.supabaseService.getDailyObservation(userId, todayDate).catch(() => null),
      ]);
    } catch (err: any) {
      this.logger.warn(`Context fetch failed: ${err?.message}`);
    }

    const memoriesText = memories.length > 0
      ? memories.map((m: any, i: number) => `${i + 1}. ${m.content}`).join('\n')
      : 'No memories yet.';
    const summariesText = sessionSummaries.length > 0
      ? sessionSummaries.join('\n')
      : '';
    const observationText = (dailyObs as any)?.sentence ?? '';

    const profile = await this.supabaseService.getProfile(userId).catch(() => null);
    const tone = (profile as any)?.tone ?? 'gentle';
    const toneClause =
      tone === 'direct'   ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
      : tone === 'no_bs'  ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
      : '';

    // ── Assemble system prompt ─────────────────────────────────────────────────
    let systemPrompt = CONVERSATION_PROMPT;

    // 1. Memories
    systemPrompt += `\n\n---\n\nWhat this person has chosen to remember:\n${memoriesText}`;

    // 2. Session summaries (omit if empty)
    if (summariesText) {
      systemPrompt += `\n\n---\n\nRecent sessions:\n${summariesText}`;
    }

    // 3. Today's observation (omit if empty)
    if (observationText) {
      systemPrompt += `\n\n---\n\nToday's observation:\n${observationText}`;
    }

    // 4. Tone override
    if (toneClause) {
      systemPrompt += toneClause;
    }

    // 5. Language clause
    if (language && language !== 'en') {
      systemPrompt += `\n\nIMPORTANT: You MUST respond in ${languageName(language)}. Always use ${languageName(language)} language for your responses.`;
    }

    // 6. What they just said — last 3 messages verbatim
    const lastThree = recentMessages.slice(-3);
    if (lastThree.length > 0) {
      const lines = lastThree.map((m: any) => {
        const label = m.role === 'assistant' ? 'anima' : 'user';
        return `${label}: ${(m.content ?? '').trim()}`;
      }).join('\n');
      systemPrompt += `\n\n---\n\nWhat they just said:\n${lines}`;
    }

    // 7. Absent topic categories
    const searchCorpus = [
      memoriesText,
      ...recentMessages.map((m: any) => m.content ?? ''),
    ].join(' ').toLowerCase();

    const absentTopics = Object.keys(TOPIC_KEYWORDS).filter((category) =>
      !TOPIC_KEYWORDS[category]!.some((kw) => searchCorpus.includes(kw))
    );

    if (absentTopics.length > 0) {
      systemPrompt += `\n\n---\n\nTopics this person has never mentioned — Anima may notice the absence:\n${absentTopics.join('\n')}`;
    }

    const messageHistory = recentMessages
      .slice(0, -1)
      .filter((m: any) => m.content && m.content.trim().length > 0)
      .map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content as string }));

    const imageParam = hasImage
      ? { base64: imageBase64!, mimeType: normalizeMimeType(imageMimeType!) }
      : undefined;

    return { imageUrl, systemPrompt, messageHistory, imageParam, todayDate, recentMessages, memoriesText };
  }

  // ── Shared extraction helper ───────────────────────────────────────────────

  private async runExtraction(
    userId: string,
    recentMessages: any[],
    memoriesText: string,
    todayDate: string,
  ): Promise<{ candidate?: { candidate: string; confidence: number } }> {
    const lastUserMessage = recentMessages[recentMessages.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== 'user') return {};

    try {
      const extracted = await this.claudeService.unifiedExtract(
        recentMessages,
        memoriesText,
      );
      const excerpt = lastUserMessage.content?.slice(0, 150) ?? '';

      for (const memContent of extracted.memories) {
        this.supabaseService
          .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
          .catch((err) => this.logger.warn(`Memory save failed: ${err?.message}`));
      }
      if (extracted.observation) {
        this.supabaseService
          .upsertDailyObservation(userId, todayDate, extracted.observation)
          .catch((err) => this.logger.warn(`Observation save failed: ${err?.message}`));
      }

      this.supabaseService
        .addAuditEvent(userId, 'journal_generated', `Extraction ran after message`)
        .catch(() => {});

      if (extracted.memories.length > 0) {
        return { candidate: { candidate: extracted.memories[0]!, confidence: 0.8 } };
      }
    } catch (err: any) {
      this.logger.warn(`Unified extraction failed: ${err?.message}`);
    }
    return {};
  }

  // ── Public methods ─────────────────────────────────────────────────────────

  async getMessages(userId: string, limit = 50, todayOnly = false) {
    if (todayOnly) {
      return this.supabaseService.getMessagesByDate(userId, new Date().toISOString().split('T')[0]!);
    }
    return this.supabaseService.getMessages(userId, limit);
  }

  async getImageMessages(userId: string, month?: string) {
    return this.supabaseService.getImageMessages(userId, month);
  }

  /** Original non-streaming send — kept for fallback compatibility. */
  async sendMessage(
    userId: string,
    content: string,
    language?: string,
    imageBase64?: string,
    imageMimeType?: string,
  ) {
    this.logger.log(`sendMessage: userId=${userId} contentLen=${content?.length ?? 0}`);

    const ctx = await this.buildSendContext(userId, content, language, imageBase64, imageMimeType);

    let aiResponse: string;
    try {
      aiResponse = await this.claudeService.chat(
        ctx.systemPrompt,
        ctx.messageHistory,
        content ?? '',
        ctx.imageParam,
      );
      this.logger.log(`Claude responded (${aiResponse.length} chars)`);
    } catch (err: any) {
      this.logger.error(`Claude API error: ${err?.message}`);
      throw err;
    }

    const savedResponse = await this.supabaseService.createMessage(userId, 'assistant', aiResponse);
    const { candidate } = await this.runExtraction(
      userId, ctx.recentMessages, ctx.memoriesText, ctx.todayDate,
    );

    return { ...savedResponse, candidate };
  }

  /** SSE streaming send — yields token/done/error events. */
  async *streamMessage(
    userId: string,
    content: string,
    language?: string,
    imageBase64?: string,
    imageMimeType?: string,
  ): AsyncIterable<StreamEvent> {
    this.logger.log(`streamMessage: userId=${userId} contentLen=${content?.length ?? 0}`);

    let ctx: Awaited<ReturnType<typeof this.buildSendContext>>;
    try {
      ctx = await this.buildSendContext(userId, content, language, imageBase64, imageMimeType);
    } catch (err: any) {
      this.logger.error(`buildSendContext failed: ${err?.message}`);
      yield { type: 'error', message: err.message };
      return;
    }

    // Stream Claude tokens
    let fullResponse = '';
    try {
      for await (const token of this.claudeService.chatStream(
        ctx.systemPrompt, ctx.messageHistory, content ?? '', ctx.imageParam,
      )) {
        fullResponse += token;
        yield { type: 'token', token };
      }
    } catch (err: any) {
      this.logger.error(`Claude stream error: ${err?.message}`);
      yield { type: 'error', message: err.message };
      return;
    }

    // Save response to DB
    let savedResponse: any;
    try {
      savedResponse = await this.supabaseService.createMessage(userId, 'assistant', fullResponse);
    } catch (err: any) {
      this.logger.error(`Failed to save AI message: ${err?.message}`);
      yield { type: 'error', message: 'Failed to save response' };
      return;
    }

    // Run extraction (awaited so candidate is available for done event)
    const { candidate } = await this.runExtraction(
      userId, ctx.recentMessages, ctx.memoriesText, ctx.todayDate,
    );

    yield { type: 'done', messageId: savedResponse.id, candidate };
  }

  async endSession(userId: string) {
    const todayDate = new Date().toISOString().split('T')[0]!;
    const messages = await this.supabaseService.getMessagesByDate(userId, todayDate);
    if (messages.length < 2) return null;

    let summary = '';
    let title = '';
    try {
      const result = await this.claudeService.generateSessionSummary(messages);
      summary = result.summary;
      title = result.title;
    } catch (err: any) {
      this.logger.warn(`Session summary generation failed: ${err?.message}`);
      return null;
    }

    const saved = await this.supabaseService
      .upsertConversation(userId, todayDate, summary, title, messages.length)
      .catch((err: any) => { this.logger.warn(`Failed to save conversation: ${err?.message}`); return null; });

    this.supabaseService
      .addAuditEvent(userId, 'journal_generated', `Session summarized: ${title}`)
      .catch(() => {});

    return saved;
  }
}
