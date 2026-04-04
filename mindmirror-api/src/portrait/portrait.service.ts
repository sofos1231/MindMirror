import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

function getWeekStart(): string {
  const d = new Date();
  const day = d.getDay(); // 0=Sun
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split('T')[0]!;
}

@Injectable()
export class PortraitService {
  private readonly logger = new Logger(PortraitService.name);

  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async getLatest(userId: string) {
    return this.supabaseService.getLatestPortrait(userId);
  }

  async getAll(userId: string) {
    return this.supabaseService.getAllPortraits(userId);
  }

  async generate(userId: string) {
    const weekStart = getWeekStart();

    // Return cached if already generated this week
    const existing = await this.supabaseService.getLatestPortrait(userId);
    if (existing?.week_start === weekStart && existing?.portrait) return existing;

    return this.generateAndSave(userId, weekStart);
  }

  private async generateAndSave(userId: string, weekStart: string) {
    const [recentMessages, memories] = await Promise.all([
      this.supabaseService.getMessages(userId, 50),
      this.supabaseService.getMemories(userId),
    ]);

    const memoriesText = memories
      .slice(0, 20)
      .map((m: any) => m.content)
      .join('\n');

    const { portrait } = await this.claudeService.generatePortrait(
      recentMessages,
      memoriesText,
    );

    if (!portrait) return null;

    const result = await this.supabaseService.upsertPortrait(userId, weekStart, portrait);

    this.supabaseService
      .addAuditEvent(userId, 'portrait_generated', 'Weekly portrait rebuilt')
      .catch(() => {});

    return result;
  }

  /** Every Sunday at 8pm — rebuild portraits for all active users */
  @Cron('0 20 * * 0')
  async rebuildAllPortraits() {
    this.logger.log('Sunday cron: rebuilding portraits for active users');
    const weekStart = getWeekStart();
    const users = await this.supabaseService.getActiveUsersThisWeek().catch(() => []);

    for (const user of users) {
      try {
        await this.generateAndSave(user.id, weekStart);
        this.logger.log(`Portrait rebuilt for user ${user.id}`);
      } catch (err: any) {
        this.logger.warn(`Portrait rebuild failed for user ${user.id}: ${err?.message}`);
      }
    }
  }
}
