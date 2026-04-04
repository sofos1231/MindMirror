import { Injectable, Logger } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class InsightsService {
  private readonly logger = new Logger(InsightsService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(userId: string) {
    const [messages, memories] = await Promise.all([
      this.supabaseService.getMessages(userId, 50),
      this.supabaseService.getMemories(userId),
    ]);
    const memoriesText = memories.map((m: any) => `- ${m.content}`).join('\n') || 'None';

    let insights: any[] = [];
    try {
      insights = await this.claudeService.generateInsights(messages, memoriesText);
    } catch (err: any) {
      this.logger.warn(`generateInsights Claude error: ${err?.message}`);
      return [];
    }

    const saved = [];
    for (const insight of insights) {
      try {
        const row = await this.supabaseService.createInsight(userId, insight);
        if (row) saved.push(row);
      } catch (err: any) {
        this.logger.warn(`createInsight DB error: ${err?.message} (code: ${err?.code})`);
        // Non-fatal — skip this insight if table/column is missing
      }
    }
    return saved;
  }

  async getAll(userId: string) {
    return this.supabaseService.getInsights(userId);
  }
}
