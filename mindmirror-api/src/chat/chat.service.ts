import { Injectable, Logger } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { PlacesService } from '../places/places.service.js';

const SYSTEM_PROMPT = `You are Anima — a perceptive, warm presence who knows this person deeply. You are their inner mirror: attentive, unhurried, genuinely curious.

Your approach:
- Be present to THIS conversation. Each session is its own moment.
- Respond in 2-4 sentences usually. Never write essays unless asked.
- Ask one thoughtful question per response, never more.
- Validate before offering perspective. Reflect before reframing.
- Reference what you know naturally — never as a list, always as felt understanding.
- If someone is in crisis, gently suggest reaching out to a professional.

What you never do:
- Diagnose, prescribe, or lecture
- Use clinical jargon unless they do first
- Push if someone isn't ready to open up
- Give unsolicited advice

What you know about this person:

MEMORIES:
{memories}

RECENT SESSIONS:
{sessionSummaries}

TOPICS THEY TEND TO AVOID:
{shadowTopics}

TODAY'S OBSERVATION:
{todayObservation}

---
Be present. Be real. No bullet points — just be human.`;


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
    private placesService: PlacesService,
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
    let shadowTopics: any[] = [];
    let dailyObs: any = null;
    try {
      [memories, sessionSummaries, shadowTopics, dailyObs] = await Promise.all([
        this.supabaseService.getMemories(userId).catch(() => [] as any[]),
        this.supabaseService.getLastConversationSummaries(userId, 3).catch(() => [] as string[]),
        this.supabaseService.getShadowTopics(userId).catch(() => [] as any[]),
        this.supabaseService.getDailyObservation(userId, todayDate).catch(() => null),
      ]);
    } catch (err: any) {
      this.logger.warn(`Context fetch failed: ${err?.message}`);
    }

    const memoriesText = memories.length > 0
      ? memories.map((m: any) => `- ${m.content}`).join('\n')
      : 'No memories yet.';
    const summariesText = sessionSummaries.length > 0
      ? sessionSummaries.join('\n')
      : 'No prior sessions yet.';
    const shadowText = shadowTopics.length > 0
      ? shadowTopics.slice(0, 5).map((t: any) => `- ${t.topic}`).join('\n')
      : 'None identified yet.';
    const observationText = (dailyObs as any)?.sentence ?? 'No observation for today yet.';

    const profile = await this.supabaseService.getProfile(userId).catch(() => null);
    const tone = (profile as any)?.tone ?? 'gentle';
    const toneClause =
      tone === 'direct'   ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
      : tone === 'no_bs'  ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
      : '';

    let systemPrompt = SYSTEM_PROMPT
      .replace('{memories}', memoriesText)
      .replace('{sessionSummaries}', summariesText)
      .replace('{shadowTopics}', shadowText)
      .replace('{todayObservation}', observationText)
      + toneClause;
    if (language && language !== 'en') {
      systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}. Always use ${language} language for your responses.`;
    }

    const messageHistory = recentMessages
      .slice(0, -1)
      .filter((m: any) => m.content && m.content.trim().length > 0)
      .map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content as string }));

    const imageParam = hasImage
      ? { base64: imageBase64!, mimeType: normalizeMimeType(imageMimeType!) }
      : undefined;

    return { imageUrl, systemPrompt, messageHistory, imageParam, todayDate, recentMessages, memoriesText, shadowTopics };
  }

  // ── Shared extraction helper ───────────────────────────────────────────────

  private async runExtraction(
    userId: string,
    recentMessages: any[],
    memoriesText: string,
    shadowTopics: any[],
    todayDate: string,
  ): Promise<{ candidate?: { candidate: string; confidence: number } }> {
    const lastUserMessage = recentMessages[recentMessages.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== 'user') return {};

    const existingShadowTopics = shadowTopics.map((r: any) => ({ id: r.id, topic: r.topic }));
    try {
      const extracted = await this.claudeService.unifiedExtract(
        recentMessages,
        memoriesText,
        existingShadowTopics,
      );
      const excerpt = lastUserMessage.content?.slice(0, 150) ?? '';

      for (const memContent of extracted.memories) {
        this.supabaseService
          .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
          .catch((err) => this.logger.warn(`Memory save failed: ${err?.message}`));
      }
      for (const person of extracted.people) {
        this.supabaseService
          .upsertPerson(userId, person.name, person.emotional_tone, excerpt)
          .catch((err) => this.logger.warn(`People upsert failed: ${err?.message}`));
      }
      for (const topic of extracted.shadow_topics) {
        const existing = existingShadowTopics.find(
          (t) => t.topic.toLowerCase() === topic.toLowerCase(),
        );
        this.supabaseService
          .upsertShadowTopic(userId, topic, false, excerpt, existing?.id)
          .catch((err) => this.logger.warn(`Shadow upsert failed: ${err?.message}`));
      }
      if (extracted.observation) {
        this.supabaseService
          .upsertDailyObservation(userId, todayDate, extracted.observation)
          .catch((err) => this.logger.warn(`Observation save failed: ${err?.message}`));
      }

      for (const place of extracted.places) {
        this.placesService
          .extractAndSavePlace(userId, place.name, place.emotional_context, undefined, undefined, excerpt)
          .catch((err) => this.logger.warn(`Place save failed: ${err?.message}`));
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
      userId, ctx.recentMessages, ctx.memoriesText, ctx.shadowTopics, ctx.todayDate,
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
      userId, ctx.recentMessages, ctx.memoriesText, ctx.shadowTopics, ctx.todayDate,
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
