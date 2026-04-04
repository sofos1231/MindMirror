import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

// Loaded once at startup. CWD is mindmirror-api/ when the NestJS process runs.
const OBSERVATION_PROMPT = readFileSync(
  resolve(process.cwd(), '../prompts/observation.md'),
  'utf-8',
);

@Injectable()
export class DailyObservationService {
  private readonly logger = new Logger(DailyObservationService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getToday(userId: string) {
    const today = new Date().toISOString().split('T')[0]!;
    return this.supabaseService.getDailyObservation(userId, today);
  }

  async getLatest(userId: string) {
    return this.supabaseService.getMostRecentObservation(userId);
  }

  async generate(userId: string) {
    const today = new Date().toISOString().split('T')[0]!;

    // Return cached observation if one already exists for today
    const existing = await this.supabaseService.getDailyObservation(userId, today);
    if (existing?.sentence) return existing;

    // Fetch the 20 most recently saved memories (already sorted by created_at desc)
    const allMemories = await this.supabaseService.getMemories(userId);
    const memories = allMemories.slice(0, 20);

    if (memories.length === 0) return null;

    const profile = await this.supabaseService.getProfile(userId).catch(() => null);
    const language: string = (profile as any)?.language ?? 'en';
    const langNames: Record<string, string> = {
      he: 'Hebrew', ar: 'Arabic', fr: 'French', de: 'German',
      es: 'Spanish', ru: 'Russian', pt: 'Portuguese', zh: 'Chinese',
      ja: 'Japanese', ko: 'Korean', it: 'Italian',
    };
    const languageClause = language !== 'en' && langNames[language]
      ? `\n\nIMPORTANT: Write the observation in ${langNames[language]}. The sentence must be in ${langNames[language]}.`
      : '';

    const isNewUser = memories.length < 3;

    // Format as a numbered list injected under the required heading
    const memoriesList = memories
      .map((m: any, i: number) => `${i + 1}. ${m.content}`)
      .join('\n');

    const userMessage = isNewUser
      ? `What this person has chosen to remember:\n\n${memoriesList}\n\nNote: this person is new. These are their onboarding responses only, not accumulated memories. Generate an observation that is personal but appropriately shallow — do not imply patterns or history that don't exist yet.${languageClause}`
      : `What this person has chosen to remember:\n\n${memoriesList}${languageClause}`;

    const delays = [1000, 2000, 4000];
    let lastError: any;

    for (let attempt = 0; attempt <= delays.length; attempt++) {
      if (attempt > 0) {
        await this.sleep(delays[attempt - 1]);
      }
      try {
        const sentence = await this.claudeService.chat(
          OBSERVATION_PROMPT,
          [],
          userMessage,
        );
        const trimmed = sentence.trim();
        return this.supabaseService.upsertDailyObservation(userId, today, trimmed);
      } catch (err: any) {
        lastError = err;
        this.logger.warn(`Observation attempt ${attempt + 1} failed: ${err?.message}`);
      }
    }

    this.logger.error(`All 3 observation retries failed. Falling back to last known. Error: ${lastError?.message}`);
    return this.supabaseService.getMostRecentObservation(userId);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
