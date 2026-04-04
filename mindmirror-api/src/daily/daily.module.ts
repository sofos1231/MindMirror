import { Module } from '@nestjs/common';
import { DailyService } from './daily.service.js';
import { DailyController } from './daily.controller.js';
import { SupabaseModule } from '../common/supabase/supabase.module.js';
import { ClaudeModule } from '../common/claude/claude.module.js';

@Module({
  imports: [SupabaseModule, ClaudeModule],
  providers: [DailyService],
  controllers: [DailyController],
})
export class DailyModule {}
