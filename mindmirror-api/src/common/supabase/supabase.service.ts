import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private client!: SupabaseClient;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.client = createClient(
      this.configService.getOrThrow<string>('SUPABASE_URL'),
      this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
    );
  }

  // --- Messages ---

  async getMessages(userId: string, limit = 50): Promise<any[]> {
    const { data, error } = await this.client
      .from('messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data ?? [];
  }

  async getMessagesByDate(userId: string, date: string): Promise<any[]> {
    const startOfDay = `${date}T00:00:00.000Z`;
    const endOfDay = `${date}T23:59:59.999Z`;

    const { data, error } = await this.client
      .from('messages')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', startOfDay)
      .lte('created_at', endOfDay)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  async createMessage(
    userId: string,
    role: 'user' | 'assistant',
    content: string,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('messages')
      .insert({ user_id: userId, role, content })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getMessageCount(userId: string): Promise<number> {
    const { count, error } = await this.client
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) throw error;
    return count ?? 0;
  }

  // --- Memories ---

  async deleteMemory(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from('memories')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
  }

  async getMemories(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('memories')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  async createMemory(
    userId: string,
    content: string,
    category?: string,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('memories')
      .insert({ user_id: userId, content, category })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateMemory(id: string, content: string): Promise<any> {
    const { data, error } = await this.client
      .from('memories')
      .update({ content })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // --- Journal Entries ---

  async getJournalEntries(userId: string, month?: string): Promise<any[]> {
    let query = this.client
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (month) {
      const startDate = `${month}-01`;
      const [year, mon] = month.split('-').map(Number);
      const endDate = new Date(year!, mon!, 0).toISOString().split('T')[0];
      query = query.gte('date', startDate).lte('date', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async getJournalEntry(userId: string, date: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async upsertJournalEntry(
    userId: string,
    date: string,
    summary: string,
    mood: string,
    keyTopics: string[],
  ): Promise<any> {
    const { data, error } = await this.client
      .from('journal_entries')
      .upsert(
        {
          user_id: userId,
          date,
          summary,
          mood,
          key_topics: keyTopics,
        },
        { onConflict: 'user_id,date' },
      )
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}
