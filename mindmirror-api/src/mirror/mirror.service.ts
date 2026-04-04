import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  return d.toISOString().split('T')[0]!;
}

@Injectable()
export class MirrorService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(userId: string) {
    const weekStart = getWeekStart(new Date());
    const messages = await this.supabaseService.getMessages(userId, 200);
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText = memories.map((m: any) => `- ${m.content}`).join('\n') || 'None';

    const { letter } = await this.claudeService.generateWeeklyLetter(messages, memoriesText);
    if (!letter) return null;

    return this.supabaseService.upsertWeeklyLetter(userId, weekStart, letter);
  }

  async getLetters(userId: string) {
    return this.supabaseService.getWeeklyLetters(userId);
  }
}
