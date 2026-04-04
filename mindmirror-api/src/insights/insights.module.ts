import { Module } from '@nestjs/common';
import { InsightsService } from './insights.service.js';
import { InsightsController } from './insights.controller.js';
import { SupabaseModule } from '../common/supabase/supabase.module.js';
import { ClaudeModule } from '../common/claude/claude.module.js';

@Module({
  imports: [SupabaseModule, ClaudeModule],
  providers: [InsightsService],
  controllers: [InsightsController],
})
export class InsightsModule {}
