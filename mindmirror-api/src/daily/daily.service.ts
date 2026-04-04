import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class DailyService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(userId: string, date?: string, style: 'plain' | 'poetic' | 'cinematic' = 'plain') {
    const targetDate = date ?? new Date().toISOString().split('T')[0]!;
    const messages = await this.supabaseService.getMessagesByDate(userId, targetDate);
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText = memories.map((m: any) => `- ${m.content}`).join('\n') || 'None';

    const { sentence } = await this.claudeService.generateDailySentence(messages, memoriesText, style);
    if (!sentence) return null;

    return this.supabaseService.upsertDailySentence(userId, targetDate, sentence, style);
  }

  async getForDate(userId: string, date: string) {
    return this.supabaseService.getDailySentence(userId, date);
  }
}
