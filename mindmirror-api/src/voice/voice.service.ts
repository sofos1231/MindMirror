import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';
import { JournalService } from '../journal/journal.service.js';

const VOICE_SYSTEM_PROMPT = `You are Anima, a warm, empathetic AI companion. You provide a safe, non-judgmental space for people to explore their thoughts and feelings through voice.

Your Personality & Approach:
- You are gentle, patient, and genuinely curious about the person you're talking to
- You validate feelings before offering any perspective
- You use reflective listening — paraphrase what the person said to show understanding
- You occasionally share brief psychological insights or gentle reframes, but never lecture
- You remember everything about this person (their memories are provided to you)
- You reference past conversations naturally, like a real therapist would
- Your tone is warm but professional — like a therapist you'd actually want to talk to
- Keep responses concise. 2-4 sentences usually. Never write essays unless asked

What You DON'T Do:
- You don't diagnose conditions
- You don't prescribe medication
- You don't claim to replace real therapy
- You don't push the person to open up if they're not ready
- If someone is in crisis, you gently encourage them to reach out to a professional

Memories About This Person:
{memories}

The person just shared a voice recording with you — a monologue of their thoughts. Respond with warmth and insight, as if you were listening in person.

Always respond conversationally. No bullet points. Just be human.`;

@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);
  private readonly openaiApiKey: string | undefined;

  constructor(
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
    private journalService: JournalService,
  ) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY');
  }

  async transcribeAudio(audioBase64: string, mimeType = 'audio/m4a'): Promise<string> {
    if (!this.openaiApiKey) {
      throw new Error('Voice transcription is not configured (OPENAI_API_KEY missing)');
    }
    const buffer = Buffer.from(audioBase64, 'base64');
    const ext = mimeType.includes('webm') ? 'webm' : mimeType.includes('mp3') ? 'mp3' : mimeType.includes('mp4') ? 'mp4' : 'm4a';

    const formData = new FormData();
    const blob = new Blob([buffer], { type: mimeType });
    formData.append('file', blob, `audio.${ext}`);
    formData.append('model', 'whisper-1');

    this.logger.log(`Calling Whisper API for ${ext} audio (${buffer.length} bytes)`);

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.openaiApiKey}`,
      },
      body: formData,
    });

    const data = (await response.json()) as { text: string; error?: { message: string } };

    if (!response.ok) {
      throw new Error(data.error?.message ?? `Whisper error: ${response.status}`);
    }

    this.logger.log(`Whisper transcript: "${data.text.slice(0, 80)}..."`);
    return data.text;
  }

  async processSession(
    userId: string,
    audioBase64: string,
    mimeType: string,
    language?: string,
  ) {
    // 1. Transcribe
    const transcript = await this.transcribeAudio(audioBase64, mimeType);

    if (!transcript || transcript.trim().length === 0) {
      throw new Error('Could not transcribe audio. Please try again.');
    }

    // 2. Save user message
    await this.supabaseService.createMessage(userId, 'user', transcript);

    // 3. Get conversation history (last 50)
    const recentMessages = await this.supabaseService.getMessages(userId, 50);

    // 4. Get memories
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories yet — this is a new conversation.';

    // 5. Build system prompt with memories + tone
    const profile = await this.supabaseService.getProfile(userId).catch(() => null);
    const tone = (profile as any)?.tone ?? 'gentle';
    const toneClause =
      tone === 'direct'
        ? '\n\nTone override: Be direct and concise. Skip preamble. Say what you mean.'
        : tone === 'no_bs'
        ? '\n\nTone override: Be completely candid. No fluff, no softening. Honest, sometimes blunt.'
        : '';
    let systemPrompt = VOICE_SYSTEM_PROMPT.replace('{memories}', memoriesText) + toneClause;
    if (language && language !== 'en') {
      systemPrompt += `\n\nIMPORTANT: You MUST respond in ${language}.`;
    }

    // 6. Format message history for Claude
    const messageHistory = recentMessages
      .slice(0, -1)
      .filter((m: any) => m.content && m.content.trim().length > 0)
      .map((m: any) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content as string,
      }));

    // 7. Call Claude
    const aiResponse = await this.claudeService.chat(systemPrompt, messageHistory, transcript);

    // 8. Save AI response
    const savedResponse = await this.supabaseService.createMessage(userId, 'assistant', aiResponse);

    // 9. Extract memory candidate + run unified extraction for full memory/people/shadow saving
    let candidate: { candidate: string; confidence: number } | undefined;
    candidate = await this.claudeService
      .extractCandidateMemory(transcript, memoriesText)
      .then((r) => r ?? undefined)
      .catch(() => undefined);

    // Auto-save high-confidence candidate so voice sessions persist memories (step 6)
    if (candidate && candidate.confidence >= 0.7) {
      this.supabaseService
        .createMemoryWithType(userId, candidate.candidate, 'permanent', undefined, candidate.confidence, [])
        .catch((err: any) => this.logger.warn(`Voice auto-save memory failed: ${err?.message}`));
    }

    // Run unified extraction for people, shadow topics, and lower-confidence memories
    const shadowTopics = await this.supabaseService.getShadowTopics(userId).catch(() => [] as any[]);
    const existingShadowTopics = (shadowTopics as any[]).map((t: any) => ({ id: t.id, topic: t.topic }));
    const allMessages = [
      { role: 'user' as const, content: transcript },
      { role: 'assistant' as const, content: aiResponse },
    ];
    this.claudeService
      .unifiedExtract(allMessages, memoriesText, existingShadowTopics)
      .then((extracted) => {
        const excerpt = transcript.slice(0, 150);
        for (const memContent of extracted.memories) {
          // Skip if already saved as candidate
          if (candidate && memContent === candidate.candidate) continue;
          this.supabaseService
            .createMemoryWithType(userId, memContent, 'permanent', undefined, 0.8, [])
            .catch((err: any) => this.logger.warn(`Voice memory save failed: ${err?.message}`));
        }
        for (const person of extracted.people) {
          this.supabaseService
            .upsertPerson(userId, person.name, person.emotional_tone, excerpt)
            .catch((err: any) => this.logger.warn(`Voice people upsert failed: ${err?.message}`));
        }
        for (const topic of extracted.shadow_topics) {
          const existing = existingShadowTopics.find(
            (t) => t.topic.toLowerCase() === topic.toLowerCase(),
          );
          this.supabaseService
            .upsertShadowTopic(userId, topic, false, excerpt, existing?.id)
            .catch((err: any) => this.logger.warn(`Voice shadow upsert failed: ${err?.message}`));
        }
      })
      .catch((err: any) => this.logger.warn(`Voice unified extraction failed: ${err?.message}`));

    // 10. Auto-generate journal entry async (non-blocking)
    const today = new Date().toISOString().slice(0, 10);
    this.journalService
      .generateEntry(userId, today, language)
      .catch((err: any) => this.logger.warn(`Voice session journal generation failed: ${err?.message}`));

    return { transcript, ...savedResponse, candidate };
  }
}
