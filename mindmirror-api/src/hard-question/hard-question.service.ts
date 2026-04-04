import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class HardQuestionService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getToday(userId: string): Promise<{ question: string; date: string; fresh: boolean }> {
    const today = new Date().toISOString().split('T')[0]!;

    // Return cached question if already generated today
    const existing = await this.supabaseService.getHardQuestion(userId, today);
    if (existing) {
      return { question: existing.question, date: today, fresh: false };
    }

    // Gather context: recent messages + unresolved shadow topics
    const [messages, shadowTopics] = await Promise.all([
      this.supabaseService.getMessages(userId, 50),
      this.supabaseService.getShadowTopics(userId),
    ]);

    const shadows = shadowTopics.map((t: any) => ({
      topic: t.topic,
      mention_count: t.mention_count,
    }));

    const { question } = await this.claudeService.generateHardQuestion(messages, shadows);

    if (!question) {
      return { question: "What are you actually afraid of?", date: today, fresh: true };
    }

    // Cache for today
    await this.supabaseService.upsertHardQuestion(userId, today, question);

    return { question, date: today, fresh: true };
  }
}
