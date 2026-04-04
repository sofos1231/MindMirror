import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase/supabase.service.js';
import { ClaudeService } from '../common/claude/claude.service.js';

@Injectable()
export class CapsuleService {
  constructor(
    private supabaseService: SupabaseService,
    private claudeService: ClaudeService,
  ) {}

  async generate(
    userId: string,
    deliveryDate: string,
    dnaSections?: Record<string, string>,
  ) {
    const messages = await this.supabaseService.getMessages(userId, 50);
    const memories = await this.supabaseService.getMemories(userId);
    const memoriesText =
      memories.length > 0
        ? memories.map((m: any) => `- ${m.content}`).join('\n')
        : 'No memories saved yet.';

    const { letter } = await this.claudeService.generateTimeCapsuleLetter(
      messages,
      memoriesText,
      dnaSections as any,
    );

    // Save metadata only — no letter content on server
    const { data, error } = await (this.supabaseService as any).client
      .from('time_capsules')
      .insert({ user_id: userId, delivery_date: deliveryDate })
      .select('id, delivery_date, created_at')
      .single();

    if (error) throw error;

    return {
      id: data.id,
      letter,
      deliveryDate: data.delivery_date,
      generatedAt: data.created_at,
    };
  }

  async getAll(userId: string) {
    const { data, error } = await (this.supabaseService as any).client
      .from('time_capsules')
      .select('id, delivery_date, created_at')
      .eq('user_id', userId)
      .order('delivery_date', { ascending: true });

    if (error) {
      if (error.code === 'PGRST205') return [];
      throw error;
    }
    return data ?? [];
  }
}
