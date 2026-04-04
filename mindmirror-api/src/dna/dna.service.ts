import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class DnaService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(userId: string) {
    const messages = await this.supabaseService.getMessages(userId, 200);
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories saved yet.';

    const sections = await this.claudeService.generateEmotionalDNA(messages, memoriesText);
    return {
      sections,
      generatedAt: new Date().toISOString(),
    };
  }
}
