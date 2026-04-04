import { Injectable, OnModuleInit, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private readonly logger = new Logger(SupabaseService.name);
  private client!: SupabaseClient;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.client = createClient(
      this.configService.getOrThrow<string>('SUPABASE_URL'),
      this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
    );
    await this.ensureStorageBucket();
  }

  private async ensureStorageBucket() {
    const BUCKET = 'chat-images';
    const { data: buckets } = await this.client.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === BUCKET);
    if (!exists) {
      const { error } = await this.client.storage.createBucket(BUCKET, {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        fileSizeLimit: 10 * 1024 * 1024, // 10 MB
      });
      if (error) {
        this.logger.error(`Failed to create storage bucket "${BUCKET}": ${error.message}`);
      } else {
        this.logger.log(`Created storage bucket: ${BUCKET}`);
      }
    }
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
    imageUrl?: string,
  ): Promise<any> {
    const row: any = { user_id: userId, role, content };
    if (imageUrl) row.image_url = imageUrl;

    const { data, error } = await this.client
      .from('messages')
      .insert(row)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async uploadImage(
    userId: string,
    base64: string,
    mimeType: string,
  ): Promise<string> {
    const ext = mimeType.split('/')[1] ?? 'jpg';
    const path = `${userId}/${Date.now()}.${ext}`;
    const buffer = Buffer.from(base64, 'base64');

    const { error } = await this.client.storage
      .from('chat-images')
      .upload(path, buffer, { contentType: mimeType, upsert: false });

    if (error) {
      this.logger.error(`Storage upload failed: ${JSON.stringify(error)}`);
      throw new InternalServerErrorException(`Image upload failed: ${error.message}`);
    }

    const { data } = this.client.storage
      .from('chat-images')
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async getImageMessages(userId: string, month?: string): Promise<any[]> {
    let query = this.client
      .from('messages')
      .select('id, image_url, created_at')
      .eq('user_id', userId)
      .not('image_url', 'is', null)
      .order('created_at', { ascending: false });

    if (month) {
      const startDate = `${month}-01T00:00:00.000Z`;
      const [year, mon] = month.split('-').map(Number);
      const endDate = new Date(year!, mon!, 0, 23, 59, 59, 999).toISOString();
      query = query.gte('created_at', startDate).lte('created_at', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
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

  async createMemoryWithType(
    userId: string,
    content: string,
    _type?: string,
    _expiresAt?: string,
    _confidence?: number,
    _tags?: string[],
  ): Promise<any> {
    const { data, error } = await this.client
      .from('memories')
      .insert({ user_id: userId, content })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async patchMemory(
    userId: string,
    id: string,
    patch: Partial<{ content: string; type: string; tags: string[] }>,
  ): Promise<any> {
    // Only update columns that exist in the original schema
    const safe: Record<string, any> = {};
    if (patch.content !== undefined) safe.content = patch.content;

    const { data, error } = await this.client
      .from('memories')
      .update(safe)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async createMemoryEvidence(
    memoryId: string,
    sourceMessageId: string | null,
    excerpt: string,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('memory_evidence')
      .insert({ memory_id: memoryId, source_message_id: sourceMessageId, excerpt })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getMemoryEvidence(memoryId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('memory_evidence')
      .select('*')
      .eq('memory_id', memoryId)
      .order('created_at', { ascending: true });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async updateMessageSaveStatus(
    messageId: string,
    status: 'none' | 'permanent' | 'seasonal',
  ): Promise<void> {
    const { error } = await this.client
      .from('messages')
      .update({ memory_save_status: status })
      .eq('id', messageId);

    if (error) throw error;
  }

  // --- Profiles ---

  async getProfile(userId: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async ensureProfile(userId: string): Promise<void> {
    const { error } = await this.client
      .from('profiles')
      .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });

    if (error) {
      this.logger.warn(`ensureProfile upsert failed: ${error.message}`);
    }
  }

  async updateProfile(userId: string, patch: Record<string, any>): Promise<any> {
    // Upsert instead of update — handles users whose profile row was never created
    const { data, error } = await this.client
      .from('profiles')
      .upsert(
        { id: userId, ...patch, updated_at: new Date().toISOString() },
        { onConflict: 'id' },
      )
      .select()
      .single();

    if (error) {
      this.logger.warn(`updateProfile error [${error.code}]: ${error.message}`);
      if (this.isMissingTable(error)) return null; // migration not yet applied
      throw error;
    }
    return data;
  }

  /**
   * Returns true when the error is due to a missing table or column —
   * i.e. the migration hasn't been applied yet. Avoids surfacing a 500.
   *   42P01 = undefined_table (PostgreSQL)
   *   42703 = undefined_column (PostgreSQL)
   *   PGRST205 = schema cache miss (PostgREST)
   */
  private isMissingTable(error: any): boolean {
    const code = error?.code ?? '';
    return code === 'PGRST205' || code === '42P01' || code === '42703';
  }

  // --- Return Hooks ---

  async createReturnHook(userId: string, topic: string): Promise<any> {
    const { data, error } = await this.client
      .from('return_hooks')
      .insert({ user_id: userId, topic })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getLatestReturnHook(userId: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('return_hooks')
      .select('*')
      .eq('user_id', userId)
      .is('dismissed_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async dismissReturnHook(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from('return_hooks')
      .update({ dismissed_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId);

    if (error && !this.isMissingTable(error)) throw error;
  }

  // --- Daily Sentences ---

  async upsertDailySentence(
    userId: string,
    date: string,
    sentence: string,
    style: 'plain' | 'poetic' | 'cinematic',
  ): Promise<any> {
    const { data, error } = await this.client
      .from('daily_sentences')
      .upsert({ user_id: userId, date, sentence, style }, { onConflict: 'user_id,date' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getDailySentence(userId: string, date: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('daily_sentences')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  // --- Insights ---

  async createInsight(
    userId: string,
    insight: {
      trigger: string;
      pattern: string;
      cost: string;
      experiment: string;
      confidence: number;
      evidence_snippets: string[];
    },
  ): Promise<any> {
    const { data, error } = await this.client
      .from('insights')
      .insert({ user_id: userId, ...insight })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getInsights(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('insights')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- Weekly Letters ---

  async upsertWeeklyLetter(
    userId: string,
    weekStart: string,
    letter: string,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('weekly_letters')
      .upsert({ user_id: userId, week_start: weekStart, letter }, { onConflict: 'user_id,week_start' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getWeeklyLetters(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('weekly_letters')
      .select('*')
      .eq('user_id', userId)
      .order('week_start', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- People ---

  async getPeople(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('people')
      .select('*')
      .eq('user_id', userId)
      .order('mention_count', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async upsertPerson(
    userId: string,
    name: string,
    sentiment: 'positive' | 'neutral' | 'tense' | 'avoided',
    excerpt: string,
  ): Promise<void> {
    const { data: existing, error: lookupError } = await this.client
      .from('people')
      .select('id, mention_count, sentiment_history')
      .eq('user_id', userId)
      .eq('name', name)
      .maybeSingle();

    if (lookupError) { if (this.isMissingTable(lookupError)) return; throw lookupError; }

    const sentimentEntry = { sentiment, excerpt, date: new Date().toISOString() };

    if (existing) {
      const history = Array.isArray(existing.sentiment_history) ? existing.sentiment_history : [];
      const newHistory = [...history, sentimentEntry].slice(-50);

      await this.client
        .from('people')
        .update({
          mention_count: existing.mention_count + 1,
          last_mentioned_at: new Date().toISOString(),
          sentiment_history: newHistory,
        })
        .eq('id', existing.id);
    } else {
      await this.client
        .from('people')
        .insert({
          user_id: userId,
          name,
          mention_count: 1,
          last_mentioned_at: new Date().toISOString(),
          sentiment_history: [sentimentEntry],
        });
    }
  }

  async updatePersonNotes(userId: string, id: string, notes: string): Promise<any> {
    const { data, error } = await this.client
      .from('people')
      .update({ user_notes: notes })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async deletePerson(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from('people')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error && !this.isMissingTable(error)) throw error;
  }

  // --- Shared Connections ---

  async createInvite(userId: string, code: string): Promise<any> {
    // Disconnect any existing active connection first
    await this.client
      .from('shared_connections')
      .update({ status: 'disconnected' })
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .eq('status', 'active');

    const { data, error } = await this.client
      .from('shared_connections')
      .insert({ user_a_id: userId, invite_code: code, status: 'pending' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async joinByCode(userId: string, code: string): Promise<any | null> {
    const { data: conn, error: findErr } = await this.client
      .from('shared_connections')
      .select('*')
      .eq('invite_code', code.toUpperCase())
      .eq('status', 'pending')
      .maybeSingle();

    if (findErr) { if (this.isMissingTable(findErr)) return null; throw findErr; }
    if (!conn) return null;
    if (conn.user_a_id === userId) throw new Error('Cannot join your own invite');

    const { data, error } = await this.client
      .from('shared_connections')
      .update({
        user_b_id: userId,
        status: 'active',
        accepted_at: new Date().toISOString(),
        invite_code: null, // code consumed — clear it
      })
      .eq('id', conn.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getActiveConnection(userId: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('shared_connections')
      .select('*')
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .in('status', ['active', 'pending'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async disconnectConnection(userId: string): Promise<void> {
    const { error } = await this.client
      .from('shared_connections')
      .update({ status: 'disconnected' })
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
      .in('status', ['active', 'pending']);

    if (error && !this.isMissingTable(error)) throw error;
  }

  async setMemoryVisibility(userId: string, memoryId: string, visibility: 'private' | 'shared'): Promise<any> {
    const { data, error } = await this.client
      .from('memories')
      .update({ visibility })
      .eq('id', memoryId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async setInsightVisibility(userId: string, insightId: string, visibility: 'private' | 'shared'): Promise<any> {
    const { data, error } = await this.client
      .from('insights')
      .update({ visibility })
      .eq('id', insightId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getSharedMemories(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('memories')
      .select('id, content, type, tags, created_at, visibility')
      .eq('user_id', userId)
      .eq('visibility', 'shared')
      .order('created_at', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async getSharedInsights(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('insights')
      .select('id, trigger, pattern, confidence, created_at, visibility')
      .eq('user_id', userId)
      .eq('visibility', 'shared')
      .order('created_at', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- Hard Questions ---

  async getHardQuestion(userId: string, date: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('hard_questions')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async upsertHardQuestion(userId: string, date: string, question: string): Promise<any> {
    const { data, error } = await this.client
      .from('hard_questions')
      .upsert({ user_id: userId, date, question }, { onConflict: 'user_id,date' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return { question }; throw error; }
    return data;
  }

  // --- Shadow Topics ---

  async getShadowTopics(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('shadow_topics')
      .select('*')
      .eq('user_id', userId)
      .eq('resolved', false)
      .order('mention_count', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async getShadowTopic(userId: string, id: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('shadow_topics')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async upsertShadowTopic(
    userId: string,
    topic: string,
    deflected: boolean,
    excerpt: string,
    existingId?: string,
  ): Promise<void> {
    const entry = { date: new Date().toISOString(), excerpt, deflected };

    if (existingId) {
      const { data: existing } = await this.client
        .from('shadow_topics')
        .select('mention_count, deflection_count, mention_log')
        .eq('id', existingId)
        .eq('user_id', userId)
        .maybeSingle();

      if (!existing) return;

      const log = Array.isArray(existing.mention_log) ? existing.mention_log : [];
      const update: any = {
        mention_count: existing.mention_count + 1,
        mention_log: [...log, entry].slice(-30),
      };
      if (deflected) {
        update.deflection_count = existing.deflection_count + 1;
        update.last_deflection_at = new Date().toISOString();
      }
      await this.client.from('shadow_topics').update(update).eq('id', existingId);
    } else {
      const { data: existing } = await this.client
        .from('shadow_topics')
        .select('id, mention_count, deflection_count, mention_log')
        .eq('user_id', userId)
        .eq('topic', topic)
        .maybeSingle();

      if (existing) {
        const log = Array.isArray(existing.mention_log) ? existing.mention_log : [];
        const update: any = {
          mention_count: existing.mention_count + 1,
          mention_log: [...log, entry].slice(-30),
        };
        if (deflected) {
          update.deflection_count = existing.deflection_count + 1;
          update.last_deflection_at = new Date().toISOString();
        }
        await this.client.from('shadow_topics').update(update).eq('id', existing.id);
      } else {
        await this.client.from('shadow_topics').insert({
          user_id: userId,
          topic,
          mention_count: 1,
          deflection_count: deflected ? 1 : 0,
          last_deflection_at: deflected ? new Date().toISOString() : null,
          mention_log: [entry],
        });
      }
    }
  }

  async resolveShadowTopic(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from('shadow_topics')
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId);

    if (error && !this.isMissingTable(error)) throw error;
  }

  async recordShadowSurfaced(id: string): Promise<void> {
    await this.client
      .from('shadow_topics')
      .update({ last_surfaced_at: new Date().toISOString() })
      .eq('id', id);
  }

  async getEligibleShadowTopic(userId: string): Promise<any | null> {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await this.client
      .from('shadow_topics')
      .select('*')
      .eq('user_id', userId)
      .eq('resolved', false)
      .lte('first_mentioned_at', twoWeeksAgo)
      .or(`last_surfaced_at.is.null,last_surfaced_at.lte.${twoWeeksAgo}`)
      .order('mention_count', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  // --- Daily Observation ---

  async getDailyObservation(userId: string, date: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('daily_observation')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async upsertDailyObservation(userId: string, date: string, sentence: string): Promise<any> {
    const { data, error } = await this.client
      .from('daily_observation')
      .upsert({ user_id: userId, date, sentence }, { onConflict: 'user_id,date' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return { date, sentence }; throw error; }
    return data;
  }

  async getMostRecentObservation(userId: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('daily_observation')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  // --- Portraits ---

  async getLatestPortrait(userId: string): Promise<any | null> {
    const { data, error } = await this.client
      .from('portraits')
      .select('*')
      .eq('user_id', userId)
      .order('week_start', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async upsertPortrait(userId: string, weekStart: string, portrait: string): Promise<any> {
    const { data, error } = await this.client
      .from('portraits')
      .upsert({ user_id: userId, week_start: weekStart, portrait }, { onConflict: 'user_id,week_start' })
      .select()
      .single();

    if (error) { if (this.isMissingTable(error)) return { portrait }; throw error; }
    return data;
  }

  async getAllPortraits(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('portraits')
      .select('*')
      .eq('user_id', userId)
      .order('week_start', { ascending: false });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- Chapters ---

  async getChapters(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('chapters')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async replaceChapters(userId: string, chapters: Array<{ title: string; summary: string; is_current: boolean }>): Promise<any[]> {
    await this.client.from('chapters').delete().eq('user_id', userId);
    if (chapters.length === 0) return [];

    const rows = chapters.map((c) => ({
      user_id: userId,
      title: c.title,
      summary: c.summary,
      is_current: c.is_current,
    }));

    const { data, error } = await this.client
      .from('chapters')
      .insert(rows)
      .select();

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- Audit History ---

  async addAuditEvent(userId: string, eventType: string, description: string): Promise<void> {
    const { error } = await this.client
      .from('audit_history')
      .insert({ user_id: userId, event_type: eventType, description });

    if (error && !this.isMissingTable(error)) {
      this.logger.warn(`audit_history insert failed: ${error.message}`);
    }
  }

  async getAuditHistory(userId: string, limit = 50): Promise<any[]> {
    const { data, error } = await this.client
      .from('audit_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  // --- Active Users ---

  async getActiveUsersThisWeek(): Promise<Array<{ id: string }>> {
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data, error } = await this.client
      .from('messages')
      .select('user_id')
      .gte('created_at', weekAgo)
      .eq('role', 'user');

    if (error) { this.logger.warn(`getActiveUsersThisWeek failed: ${error.message}`); return []; }

    // Deduplicate user IDs
    const seen = new Set<string>();
    const users: Array<{ id: string }> = [];
    for (const row of data ?? []) {
      if (!seen.has(row.user_id)) {
        seen.add(row.user_id);
        users.push({ id: row.user_id });
      }
    }
    return users;
  }

  async getActiveUserIds(days: number): Promise<string[]> {
    const cutoff = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await this.client
      .from('messages')
      .select('user_id')
      .gte('created_at', cutoff)
      .eq('role', 'user');

    if (error) { this.logger.warn(`getActiveUserIds failed: ${error.message}`); return []; }

    const seen = new Set<string>();
    for (const row of data ?? []) seen.add(row.user_id);
    return Array.from(seen);
  }

  // --- Privacy ---

  async softDeleteMessageRange(userId: string, days: number): Promise<void> {
    const cutoff = new Date(Date.now() - days * 86400000).toISOString();
    const { error } = await this.client
      .from('messages')
      .delete()
      .eq('user_id', userId)
      .gte('created_at', cutoff);

    if (error) throw error;
  }

  async exportAllData(userId: string): Promise<Record<string, any[]>> {
    const [messages, memories, journal, insights, letters] = await Promise.all([
      this.getMessages(userId, 10000),
      this.getMemories(userId),
      this.getJournalEntries(userId),
      this.getInsights(userId),
      this.getWeeklyLetters(userId),
    ]);
    return { messages, memories, journal, insights, weekly_letters: letters };
  }

  async hardDeleteAll(userId: string): Promise<void> {
    // Cascade deletes handle child tables; deleting the profile removes everything
    // But we keep the auth.users entry — just wipe app data
    await Promise.all([
      this.client.from('messages').delete().eq('user_id', userId),
      this.client.from('memories').delete().eq('user_id', userId),
      this.client.from('journal_entries').delete().eq('user_id', userId),
      this.client.from('return_hooks').delete().eq('user_id', userId),
      this.client.from('daily_sentences').delete().eq('user_id', userId),
      this.client.from('insights').delete().eq('user_id', userId),
      this.client.from('weekly_letters').delete().eq('user_id', userId),
      this.client.from('daily_observation').delete().eq('user_id', userId),
      this.client.from('portraits').delete().eq('user_id', userId),
      this.client.from('chapters').delete().eq('user_id', userId),
      this.client.from('audit_history').delete().eq('user_id', userId),
    ]);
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

  // --- Conversations ---

  async getConversations(userId: string, limit = 30): Promise<any[]> {
    const { data, error } = await this.client
      .from('conversations')
      .select('*')
      .eq('user_id', userId)
      .not('summary', 'is', null)
      .order('date', { ascending: false })
      .limit(limit);
    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async upsertConversation(
    userId: string,
    date: string,
    summary: string,
    title: string,
    messageCount: number,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('conversations')
      .upsert(
        { user_id: userId, date, summary, title, message_count: messageCount },
        { onConflict: 'user_id,date' },
      )
      .select()
      .single();
    if (error) { if (this.isMissingTable(error)) return null; throw error; }
    return data;
  }

  async getLastConversationSummaries(userId: string, limit = 3): Promise<string[]> {
    const { data, error } = await this.client
      .from('conversations')
      .select('summary, date, title')
      .eq('user_id', userId)
      .not('summary', 'is', null)
      .order('date', { ascending: false })
      .limit(limit);
    if (error) { if (this.isMissingTable(error)) return []; return []; }
    return (data ?? []).map(
      (c: any) => `[${c.date}${c.title ? ` — ${c.title}` : ''}]: ${c.summary}`,
    );
  }

  // --- Places ---

  async upsertPlace(userId: string, name: string, emotionalContext: string): Promise<any> {
    const { data: existing, error: fetchErr } = await this.client
      .from('places')
      .select('id, mention_count, geocoded')
      .eq('user_id', userId)
      .eq('name', name)
      .maybeSingle();

    if (fetchErr && !this.isMissingTable(fetchErr)) throw fetchErr;
    if (fetchErr && this.isMissingTable(fetchErr)) return null;

    if (existing) {
      const newCount = (existing.mention_count ?? 1) + 1;
      const glowIntensity = Math.min(1.0, 0.3 + (newCount - 1) * 0.1);
      const { data, error } = await this.client
        .from('places')
        .update({
          mention_count: newCount,
          glow_intensity: glowIntensity,
          emotional_context: emotionalContext,
          last_mentioned_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select()
        .single();
      if (error) { if (this.isMissingTable(error)) return null; throw error; }
      return data;
    } else {
      const { data, error } = await this.client
        .from('places')
        .insert({
          user_id: userId,
          name,
          emotional_context: emotionalContext,
          mention_count: 1,
          glow_intensity: 0.3,
        })
        .select()
        .single();
      if (error) { if (this.isMissingTable(error)) return null; throw error; }
      return data;
    }
  }

  async updatePlaceCoords(placeId: string, latEncrypted: string, lngEncrypted: string): Promise<void> {
    const { error } = await this.client
      .from('places')
      .update({ lat_encrypted: latEncrypted, lng_encrypted: lngEncrypted, geocoded: true })
      .eq('id', placeId);
    if (error && !this.isMissingTable(error)) throw error;
  }

  async getPlaces(userId: string): Promise<any[]> {
    const { data, error } = await this.client
      .from('places')
      .select('id, name, mention_count, glow_intensity, emotional_context, geocoded, lat_encrypted, lng_encrypted, first_mentioned_at, last_mentioned_at')
      .eq('user_id', userId)
      .order('mention_count', { ascending: false });
    if (error) { if (this.isMissingTable(error)) return []; throw error; }
    return data ?? [];
  }

  async getPlaceContext(placeId: string): Promise<{ memories: any[]; people: any[] }> {
    const { data, error } = await this.client
      .from('place_memories')
      .select('context_excerpt, memories:memory_id(id, content, type, created_at), people:person_id(id, name, mention_count)')
      .eq('place_id', placeId);
    if (error) { if (this.isMissingTable(error)) return { memories: [], people: [] }; throw error; }

    const rows = data ?? [];
    const memories = rows
      .filter((r: any) => r.memories)
      .map((r: any) => ({ ...r.memories, context_excerpt: r.context_excerpt }));
    const people = rows
      .filter((r: any) => r.people)
      .map((r: any) => ({ ...r.people, context_excerpt: r.context_excerpt }));
    // Include excerpt-only rows (no linked memory or person) so the story panel
    // always has something to show even when extraction ran without a saved memory.
    const excerpts = rows
      .filter((r: any) => !r.memories && !r.people && r.context_excerpt)
      .map((r: any) => ({ id: '', content: r.context_excerpt as string, created_at: '' }));
    return { memories: [...memories, ...excerpts], people };
  }

  async addPlaceMemory(
    placeId: string,
    memoryId?: string,
    personId?: string,
    contextExcerpt?: string,
  ): Promise<void> {
    const { error } = await this.client.from('place_memories').insert({
      place_id: placeId,
      memory_id: memoryId ?? null,
      person_id: personId ?? null,
      context_excerpt: contextExcerpt ?? null,
    });
    if (error && !this.isMissingTable(error)) throw error;
  }

  async updatePlace(
    userId: string,
    placeId: string,
    patch: Partial<{ name: string; emotional_context: string }>,
  ): Promise<any> {
    const { data, error } = await this.client
      .from('places')
      .update(patch)
      .eq('id', placeId)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  // --- Journal Entries ---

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
