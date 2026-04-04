import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class ProactiveService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getSmartQuestion(userId: string): Promise<{ question: string }> {
    // Fetch last 7 days of messages
    const allMessages = await this.supabaseService.getMessages(userId, 100);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentMessages = allMessages.filter(
      (m: any) => new Date(m.created_at) >= sevenDaysAgo,
    );

    // Days since last conversation
    const lastMsg = allMessages[allMessages.length - 1];
    const daysSinceLastConversation = lastMsg
      ? Math.floor((Date.now() - new Date(lastMsg.created_at).getTime()) / (1000 * 60 * 60 * 24))
      : 99;

    // Fetch memories
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories yet.';

    // Check for an eligible shadow topic (≥2 weeks old, not surfaced recently)
    const shadow = await this.supabaseService.getEligibleShadowTopic(userId).catch(() => null);

    if (shadow) {
      // Mark it as surfaced so we don't re-surface for 2 more weeks
      await this.supabaseService.recordShadowSurfaced(shadow.id).catch(() => {});

      const count = shadow.mention_count;
      const question = await this.claudeService
        .generateSmartDailyQuestion(
          recentMessages.map((m: any) => ({ role: m.role, content: m.content })),
          memoriesText,
          daysSinceLastConversation,
          shadow.topic,
          count,
        )
        .catch(() => null);

      if (question) return question;
    }

    return this.claudeService.generateSmartDailyQuestion(
      recentMessages.map((m: any) => ({ role: m.role, content: m.content })),
      memoriesText,
      daysSinceLastConversation,
    );
  }
}
