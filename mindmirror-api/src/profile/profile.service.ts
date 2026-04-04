import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';

@Injectable()
export class ProfileService {
  constructor(private supabaseService: SupabaseService) {}

  async getProfile(userId: string) {
    return this.supabaseService.getProfile(userId);
  }

  async updatePreferences(userId: string, patch: { tone?: string; preferences?: Record<string, any>; language?: string }) {
    return this.supabaseService.updateProfile(userId, patch);
  }

  async seedProfile(
    userId: string,
    data: { name: string; seed_1: string; seed_2: string; seed_3: string },
  ): Promise<{ success: boolean }> {
    // Update display name in profiles table
    if (data.name) {
      await this.supabaseService.updateProfile(userId, { display_name: data.name });
    }

    // Create a permanent memory for each non-empty seed answer
    const seeds = [data.seed_1, data.seed_2, data.seed_3].filter(Boolean);
    await Promise.all(
      seeds.map((content) =>
        this.supabaseService.createMemoryWithType(userId, content, 'permanent'),
      ),
    );

    return { success: true };
  }
}
