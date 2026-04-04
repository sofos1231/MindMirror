import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class HooksService implements OnModuleInit {
  private readonly logger = new Logger(HooksService.name);
  private db!: SupabaseClient;

  constructor(
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  onModuleInit() {
    this.db = createClient(
      this.configService.getOrThrow<string>('SUPABASE_URL'),
      this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
    );
  }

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

  // ── Cron: every 6 hours ────────────────────────────────────────────────────

  @Cron('0 */6 * * *')
  async generateHooksForInactiveUsers() {
    this.logger.log('Cron: generating return hooks for inactive users');

    const inactiveIds = await this.getInactiveUserIds().catch((err: any) => {
      this.logger.warn(`Cron: getInactiveUserIds failed: ${err?.message}`);
      return [] as string[];
    });

    let generated = 0;
    let skipped = 0;

    for (const userId of inactiveIds) {
      try {
        const existing = await this.supabaseService.getLatestReturnHook(userId);
        if (existing) { skipped++; continue; }
        await this.generate(userId);
        generated++;
      } catch (err: any) {
        this.logger.warn(`Cron: hook generation failed for user ${userId}: ${err?.message}`);
      }
    }

    this.logger.log(`Cron complete: ${generated} generated, ${skipped} skipped (pending hook)`);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async getInactiveUserIds(): Promise<string[]> {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 3_600_000).toISOString();
    const sevenDaysAgo       = new Date(Date.now() - 7  * 86_400_000).toISOString();

    // Users with at least one message in the last 7 days (re-engagement window)
    const { data: weekData, error: weekError } = await this.db
      .from('messages')
      .select('user_id')
      .eq('role', 'user')
      .gte('created_at', sevenDaysAgo);

    if (weekError) throw new Error(`weekData query failed: ${weekError.message}`);

    const weekSet = new Set((weekData ?? []).map((r: any) => r.user_id as string));

    // Users with at least one message in the last 48 hours (still active — skip these)
    const { data: activeData, error: activeError } = await this.db
      .from('messages')
      .select('user_id')
      .eq('role', 'user')
      .gte('created_at', fortyEightHoursAgo);

    if (activeError) throw new Error(`activeData query failed: ${activeError.message}`);

    const activeSet = new Set((activeData ?? []).map((r: any) => r.user_id as string));

    // Inactive = active this week but silent for ≥48h
    return [...weekSet].filter((id) => !activeSet.has(id));
  }
}
