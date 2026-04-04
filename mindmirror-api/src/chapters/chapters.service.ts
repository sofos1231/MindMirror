import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class ChaptersService {
  private readonly logger = new Logger(ChaptersService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getAll(userId: string) {
    return this.supabaseService.getChapters(userId);
  }

  async generate(userId: string) {
    const [messages, memories, journalEntries] = await Promise.all([
      this.supabaseService.getMessages(userId, 100),
      this.supabaseService.getMemories(userId),
      this.supabaseService.getJournalEntries(userId),
    ]);

    const memoriesText = memories
      .slice(0, 20)
      .map((m: any) => m.content)
      .join('\n');

    const journalSummaries = (journalEntries as any[])
      .slice(0, 30)
      .map((j: any) => j.summary);

    const chapters = await this.claudeService.generateChapters(
      messages,
      memoriesText,
      journalSummaries,
    );

    if (chapters.length === 0) return [];

    const result = await this.supabaseService.replaceChapters(userId, chapters);

    this.supabaseService.addAuditEvent(
      userId,
      'chapter_created',
      `${chapters.length} chapter${chapters.length !== 1 ? 's' : ''} identified`,
    ).catch(() => {});

    return result;
  }

  async getAudit(userId: string) {
    return this.supabaseService.getAuditHistory(userId);
  }

  /** 1st of every month at 10am — rebuild chapters for all active users */
  @Cron('0 10 1 * *')
  async rebuildAllChapters() {
    this.logger.log('Monthly cron: rebuilding chapters for active users');
    const users = await this.supabaseService.getActiveUsersThisWeek().catch(() => []);

    for (const user of users) {
      try {
        await this.generate(user.id);
        this.logger.log(`Chapters rebuilt for user ${user.id}`);
      } catch (err: any) {
        this.logger.warn(`Chapters rebuild failed for user ${user.id}: ${err?.message}`);
      }
    }
  }
}
