import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class HooksService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(userId: string) {
    const recentMessages = await this.supabaseService.getMessages(userId, 10);
    const { topic } = await this.claudeService.generateReturnHook(recentMessages);
    if (!topic) return null;
    return this.supabaseService.createReturnHook(userId, topic);
  }

  async getLatest(userId: string) {
    return this.supabaseService.getLatestReturnHook(userId);
  }

  async dismiss(userId: string, id: string) {
    await this.supabaseService.dismissReturnHook(userId, id);
    return { success: true };
  }
}
