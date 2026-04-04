import { Module } from '@nestjs/common';
import { PrivacyService } from './privacy.service.js';
import { PrivacyController } from './privacy.controller.js';
import { SupabaseModule } from '../common/supabase/supabase.module.js';

@Module({
  imports: [SupabaseModule],
  providers: [PrivacyService],
  controllers: [PrivacyController],
})
export class PrivacyModule {}
