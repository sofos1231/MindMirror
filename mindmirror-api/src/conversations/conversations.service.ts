import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';

@Injectable()
export class ConversationsService {
  constructor(private supabaseService: SupabaseService) {}

  async getAll(userId: string, limit = 30) {
    return this.supabaseService.getConversations(userId, limit);
  }
}
