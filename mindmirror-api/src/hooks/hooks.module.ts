import { Module } from '@nestjs/common';
import { HooksService } from './hooks.service.js';
import { HooksController } from './hooks.controller.js';
import { SupabaseModule } from '../common/supabase/supabase.module.js';
import { ClaudeModule } from '../common/claude/claude.module.js';

@Module({
  imports: [SupabaseModule, ClaudeModule],
  providers: [HooksService],
  controllers: [HooksController],
})
export class HooksModule {}
