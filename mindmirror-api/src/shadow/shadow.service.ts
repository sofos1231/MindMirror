import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';

@Injectable()
export class ShadowService {
  constructor(private supabaseService: SupabaseService) {}

  async getAll(userId: string) {
    return this.supabaseService.getShadowTopics(userId);
  }

  async getOne(userId: string, id: string) {
    return this.supabaseService.getShadowTopic(userId, id);
  }

  async resolve(userId: string, id: string) {
    await this.supabaseService.resolveShadowTopic(userId, id);
    return { success: true };
  }
}
