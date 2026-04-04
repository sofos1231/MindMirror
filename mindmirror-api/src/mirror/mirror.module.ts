import { Module } from '@nestjs/common';
import { MirrorService } from './mirror.service.js';
import { MirrorController } from './mirror.controller.js';
import { SupabaseModule } from '../common/supabase/supabase.module.js';
import { ClaudeModule } from '../common/claude/claude.module.js';

@Module({
  imports: [SupabaseModule, ClaudeModule],
  providers: [MirrorService],
  controllers: [MirrorController],
})
export class MirrorModule {}
