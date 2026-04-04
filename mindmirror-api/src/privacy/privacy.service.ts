import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';

@Injectable()
export class PrivacyService {
  constructor(private supabaseService: SupabaseService) {}

  async forgetRange(userId: string, days: number) {
    await this.supabaseService.softDeleteMessageRange(userId, days);
    return { success: true };
  }

  async exportData(userId: string) {
    return this.supabaseService.exportAllData(userId);
  }

  async deleteAll(userId: string) {
    await this.supabaseService.hardDeleteAll(userId);
    return { success: true };
  }
}
