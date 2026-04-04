import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { DailyObservationService } from './daily-observation.service.js';

@Injectable()
export class ObservationSchedulerService {
  private readonly logger = new Logger(ObservationSchedulerService.name);

  constructor(
    private supabaseService: SupabaseService,
    private dailyObservationService: DailyObservationService,
  ) {}

  @Cron('0 5 * * *', { timeZone: 'UTC' })
  async runDailyObservations() {
    this.logger.log('Daily observation job started');

    const userIds = await this.supabaseService.getActiveUserIds(30);
    this.logger.log(`Generating observations for ${userIds.length} active users`);

    let success = 0;
    let failed = 0;

    for (const userId of userIds) {
      try {
        await this.dailyObservationService.generate(userId);
        success++;
      } catch (err: any) {
        this.logger.warn(`Observation failed for user ${userId}: ${err?.message}`);
        failed++;
      }
    }

    this.logger.log(`Daily observation job complete — ${success} succeeded, ${failed} failed`);
  }
}
