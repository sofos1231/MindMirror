"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var SupabaseService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupabaseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const supabase_js_1 = require("@supabase/supabase-js");
let SupabaseService = SupabaseService_1 = class SupabaseService {
    configService;
    logger = new common_1.Logger(SupabaseService_1.name);
    client;
    constructor(configService) {
        this.configService = configService;
    }
    async onModuleInit() {
        this.client = (0, supabase_js_1.createClient)(this.configService.getOrThrow('SUPABASE_URL'), this.configService.getOrThrow('SUPABASE_SERVICE_ROLE_KEY'));
        await this.ensureStorageBucket();
    }
    async ensureStorageBucket() {
        const BUCKET = 'chat-images';
        const { data: buckets } = await this.client.storage.listBuckets();
        const exists = buckets?.some((b) => b.name === BUCKET);
        if (!exists) {
            const { error } = await this.client.storage.createBucket(BUCKET, {
                public: true,
                allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
                fileSizeLimit: 10 * 1024 * 1024,
            });
            if (error) {
                this.logger.error(`Failed to create storage bucket "${BUCKET}": ${error.message}`);
            }
            else {
                this.logger.log(`Created storage bucket: ${BUCKET}`);
            }
        }
    }
    async getMessages(userId, limit = 50) {
        const { data, error } = await this.client
            .from('messages')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true })
            .limit(limit);
        if (error)
            throw error;
        return data ?? [];
    }
    async getMessagesByDate(userId, date) {
        const startOfDay = `${date}T00:00:00.000Z`;
        const endOfDay = `${date}T23:59:59.999Z`;
        const { data, error } = await this.client
            .from('messages')
            .select('*')
            .eq('user_id', userId)
            .gte('created_at', startOfDay)
            .lte('created_at', endOfDay)
            .order('created_at', { ascending: true });
        if (error)
            throw error;
        return data ?? [];
    }
    async createMessage(userId, role, content, imageUrl) {
        const row = { user_id: userId, role, content };
        if (imageUrl)
            row.image_url = imageUrl;
        const { data, error } = await this.client
            .from('messages')
            .insert(row)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async uploadImage(userId, base64, mimeType) {
        const ext = mimeType.split('/')[1] ?? 'jpg';
        const path = `${userId}/${Date.now()}.${ext}`;
        const buffer = Buffer.from(base64, 'base64');
        const { error } = await this.client.storage
            .from('chat-images')
            .upload(path, buffer, { contentType: mimeType, upsert: false });
        if (error) {
            this.logger.error(`Storage upload failed: ${JSON.stringify(error)}`);
            throw new common_1.InternalServerErrorException(`Image upload failed: ${error.message}`);
        }
        const { data } = this.client.storage
            .from('chat-images')
            .getPublicUrl(path);
        return data.publicUrl;
    }
    async getImageMessages(userId, month) {
        let query = this.client
            .from('messages')
            .select('id, image_url, created_at')
            .eq('user_id', userId)
            .not('image_url', 'is', null)
            .order('created_at', { ascending: false });
        if (month) {
            const startDate = `${month}-01T00:00:00.000Z`;
            const [year, mon] = month.split('-').map(Number);
            const endDate = new Date(year, mon, 0, 23, 59, 59, 999).toISOString();
            query = query.gte('created_at', startDate).lte('created_at', endDate);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        return data ?? [];
    }
    async getMessageCount(userId) {
        const { count, error } = await this.client
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId);
        if (error)
            throw error;
        return count ?? 0;
    }
    async deleteMemory(userId, id) {
        const { error } = await this.client
            .from('memories')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);
        if (error)
            throw error;
    }
    async getMemories(userId) {
        const { data, error } = await this.client
            .from('memories')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error)
            throw error;
        return data ?? [];
    }
    async createMemory(userId, content, category) {
        const { data, error } = await this.client
            .from('memories')
            .insert({ user_id: userId, content, category })
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async updateMemory(id, content) {
        const { data, error } = await this.client
            .from('memories')
            .update({ content })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async createMemoryWithType(userId, content, _type, _expiresAt, _confidence, _tags) {
        const { data, error } = await this.client
            .from('memories')
            .insert({ user_id: userId, content })
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async patchMemory(userId, id, patch) {
        const safe = {};
        if (patch.content !== undefined)
            safe.content = patch.content;
        const { data, error } = await this.client
            .from('memories')
            .update(safe)
            .eq('id', id)
            .eq('user_id', userId)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async createMemoryEvidence(memoryId, sourceMessageId, excerpt) {
        const { data, error } = await this.client
            .from('memory_evidence')
            .insert({ memory_id: memoryId, source_message_id: sourceMessageId, excerpt })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getMemoryEvidence(memoryId) {
        const { data, error } = await this.client
            .from('memory_evidence')
            .select('*')
            .eq('memory_id', memoryId)
            .order('created_at', { ascending: true });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async updateMessageSaveStatus(messageId, status) {
        const { error } = await this.client
            .from('messages')
            .update({ memory_save_status: status })
            .eq('id', messageId);
        if (error)
            throw error;
    }
    async getProfile(userId) {
        const { data, error } = await this.client
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        if (error && error.code !== 'PGRST116')
            throw error;
        return data;
    }
    async ensureProfile(userId) {
        const { error } = await this.client
            .from('profiles')
            .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
        if (error) {
            this.logger.warn(`ensureProfile upsert failed: ${error.message}`);
        }
    }
    async updateProfile(userId, patch) {
        const { data, error } = await this.client
            .from('profiles')
            .upsert({ id: userId, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'id' })
            .select()
            .single();
        if (error) {
            this.logger.warn(`updateProfile error [${error.code}]: ${error.message}`);
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    isMissingTable(error) {
        const code = error?.code ?? '';
        return code === 'PGRST205' || code === '42P01' || code === '42703';
    }
    async createReturnHook(userId, topic) {
        const { data, error } = await this.client
            .from('return_hooks')
            .insert({ user_id: userId, topic })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getLatestReturnHook(userId) {
        const { data, error } = await this.client
            .from('return_hooks')
            .select('*')
            .eq('user_id', userId)
            .is('dismissed_at', null)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async dismissReturnHook(userId, id) {
        const { error } = await this.client
            .from('return_hooks')
            .update({ dismissed_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', userId);
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async upsertDailySentence(userId, date, sentence, style) {
        const { data, error } = await this.client
            .from('daily_sentences')
            .upsert({ user_id: userId, date, sentence, style }, { onConflict: 'user_id,date' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getDailySentence(userId, date) {
        const { data, error } = await this.client
            .from('daily_sentences')
            .select('*')
            .eq('user_id', userId)
            .eq('date', date)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async createInsight(userId, insight) {
        const { data, error } = await this.client
            .from('insights')
            .insert({ user_id: userId, ...insight })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getInsights(userId) {
        const { data, error } = await this.client
            .from('insights')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async upsertWeeklyLetter(userId, weekStart, letter) {
        const { data, error } = await this.client
            .from('weekly_letters')
            .upsert({ user_id: userId, week_start: weekStart, letter }, { onConflict: 'user_id,week_start' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getWeeklyLetters(userId) {
        const { data, error } = await this.client
            .from('weekly_letters')
            .select('*')
            .eq('user_id', userId)
            .order('week_start', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getPeople(userId) {
        const { data, error } = await this.client
            .from('people')
            .select('*')
            .eq('user_id', userId)
            .order('mention_count', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async upsertPerson(userId, name, sentiment, excerpt) {
        const { data: existing, error: lookupError } = await this.client
            .from('people')
            .select('id, mention_count, sentiment_history')
            .eq('user_id', userId)
            .eq('name', name)
            .maybeSingle();
        if (lookupError) {
            if (this.isMissingTable(lookupError))
                return;
            throw lookupError;
        }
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
        }
        else {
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
    async updatePersonNotes(userId, id, notes) {
        const { data, error } = await this.client
            .from('people')
            .update({ user_notes: notes })
            .eq('id', id)
            .eq('user_id', userId)
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async deletePerson(userId, id) {
        const { error } = await this.client
            .from('people')
            .delete()
            .eq('id', id)
            .eq('user_id', userId);
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async createInvite(userId, code) {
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
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async joinByCode(userId, code) {
        const { data: conn, error: findErr } = await this.client
            .from('shared_connections')
            .select('*')
            .eq('invite_code', code.toUpperCase())
            .eq('status', 'pending')
            .maybeSingle();
        if (findErr) {
            if (this.isMissingTable(findErr))
                return null;
            throw findErr;
        }
        if (!conn)
            return null;
        if (conn.user_a_id === userId)
            throw new Error('Cannot join your own invite');
        const { data, error } = await this.client
            .from('shared_connections')
            .update({
            user_b_id: userId,
            status: 'active',
            accepted_at: new Date().toISOString(),
            invite_code: null,
        })
            .eq('id', conn.id)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async getActiveConnection(userId) {
        const { data, error } = await this.client
            .from('shared_connections')
            .select('*')
            .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
            .in('status', ['active', 'pending'])
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async disconnectConnection(userId) {
        const { error } = await this.client
            .from('shared_connections')
            .update({ status: 'disconnected' })
            .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
            .in('status', ['active', 'pending']);
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async setMemoryVisibility(userId, memoryId, visibility) {
        const { data, error } = await this.client
            .from('memories')
            .update({ visibility })
            .eq('id', memoryId)
            .eq('user_id', userId)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async setInsightVisibility(userId, insightId, visibility) {
        const { data, error } = await this.client
            .from('insights')
            .update({ visibility })
            .eq('id', insightId)
            .eq('user_id', userId)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async getSharedMemories(userId) {
        const { data, error } = await this.client
            .from('memories')
            .select('id, content, type, tags, created_at, visibility')
            .eq('user_id', userId)
            .eq('visibility', 'shared')
            .order('created_at', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getSharedInsights(userId) {
        const { data, error } = await this.client
            .from('insights')
            .select('id, trigger, pattern, confidence, created_at, visibility')
            .eq('user_id', userId)
            .eq('visibility', 'shared')
            .order('created_at', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getHardQuestion(userId, date) {
        const { data, error } = await this.client
            .from('hard_questions')
            .select('*')
            .eq('user_id', userId)
            .eq('date', date)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async upsertHardQuestion(userId, date, question) {
        const { data, error } = await this.client
            .from('hard_questions')
            .upsert({ user_id: userId, date, question }, { onConflict: 'user_id,date' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return { question };
            throw error;
        }
        return data;
    }
    async getShadowTopics(userId) {
        const { data, error } = await this.client
            .from('shadow_topics')
            .select('*')
            .eq('user_id', userId)
            .eq('resolved', false)
            .order('mention_count', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getShadowTopic(userId, id) {
        const { data, error } = await this.client
            .from('shadow_topics')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async upsertShadowTopic(userId, topic, deflected, excerpt, existingId) {
        const entry = { date: new Date().toISOString(), excerpt, deflected };
        if (existingId) {
            const { data: existing } = await this.client
                .from('shadow_topics')
                .select('mention_count, deflection_count, mention_log')
                .eq('id', existingId)
                .eq('user_id', userId)
                .maybeSingle();
            if (!existing)
                return;
            const log = Array.isArray(existing.mention_log) ? existing.mention_log : [];
            const update = {
                mention_count: existing.mention_count + 1,
                mention_log: [...log, entry].slice(-30),
            };
            if (deflected) {
                update.deflection_count = existing.deflection_count + 1;
                update.last_deflection_at = new Date().toISOString();
            }
            await this.client.from('shadow_topics').update(update).eq('id', existingId);
        }
        else {
            const { data: existing } = await this.client
                .from('shadow_topics')
                .select('id, mention_count, deflection_count, mention_log')
                .eq('user_id', userId)
                .eq('topic', topic)
                .maybeSingle();
            if (existing) {
                const log = Array.isArray(existing.mention_log) ? existing.mention_log : [];
                const update = {
                    mention_count: existing.mention_count + 1,
                    mention_log: [...log, entry].slice(-30),
                };
                if (deflected) {
                    update.deflection_count = existing.deflection_count + 1;
                    update.last_deflection_at = new Date().toISOString();
                }
                await this.client.from('shadow_topics').update(update).eq('id', existing.id);
            }
            else {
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
    async resolveShadowTopic(userId, id) {
        const { error } = await this.client
            .from('shadow_topics')
            .update({ resolved: true, resolved_at: new Date().toISOString() })
            .eq('id', id)
            .eq('user_id', userId);
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async recordShadowSurfaced(id) {
        await this.client
            .from('shadow_topics')
            .update({ last_surfaced_at: new Date().toISOString() })
            .eq('id', id);
    }
    async getEligibleShadowTopic(userId) {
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
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getDailyObservation(userId, date) {
        const { data, error } = await this.client
            .from('daily_observation')
            .select('*')
            .eq('user_id', userId)
            .eq('date', date)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async upsertDailyObservation(userId, date, sentence) {
        const { data, error } = await this.client
            .from('daily_observation')
            .upsert({ user_id: userId, date, sentence }, { onConflict: 'user_id,date' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return { date, sentence };
            throw error;
        }
        return data;
    }
    async getMostRecentObservation(userId) {
        const { data, error } = await this.client
            .from('daily_observation')
            .select('*')
            .eq('user_id', userId)
            .order('date', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getLatestPortrait(userId) {
        const { data, error } = await this.client
            .from('portraits')
            .select('*')
            .eq('user_id', userId)
            .order('week_start', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async upsertPortrait(userId, weekStart, portrait) {
        const { data, error } = await this.client
            .from('portraits')
            .upsert({ user_id: userId, week_start: weekStart, portrait }, { onConflict: 'user_id,week_start' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return { portrait };
            throw error;
        }
        return data;
    }
    async getAllPortraits(userId) {
        const { data, error } = await this.client
            .from('portraits')
            .select('*')
            .eq('user_id', userId)
            .order('week_start', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getChapters(userId) {
        const { data, error } = await this.client
            .from('chapters')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async replaceChapters(userId, chapters) {
        await this.client.from('chapters').delete().eq('user_id', userId);
        if (chapters.length === 0)
            return [];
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
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async addAuditEvent(userId, eventType, description) {
        const { error } = await this.client
            .from('audit_history')
            .insert({ user_id: userId, event_type: eventType, description });
        if (error && !this.isMissingTable(error)) {
            this.logger.warn(`audit_history insert failed: ${error.message}`);
        }
    }
    async getAuditHistory(userId, limit = 50) {
        const { data, error } = await this.client
            .from('audit_history')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(limit);
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getActiveUsersThisWeek() {
        const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const { data, error } = await this.client
            .from('messages')
            .select('user_id')
            .gte('created_at', weekAgo)
            .eq('role', 'user');
        if (error) {
            this.logger.warn(`getActiveUsersThisWeek failed: ${error.message}`);
            return [];
        }
        const seen = new Set();
        const users = [];
        for (const row of data ?? []) {
            if (!seen.has(row.user_id)) {
                seen.add(row.user_id);
                users.push({ id: row.user_id });
            }
        }
        return users;
    }
    async getActiveUserIds(days) {
        const cutoff = new Date(Date.now() - days * 86400000).toISOString();
        const { data, error } = await this.client
            .from('messages')
            .select('user_id')
            .gte('created_at', cutoff)
            .eq('role', 'user');
        if (error) {
            this.logger.warn(`getActiveUserIds failed: ${error.message}`);
            return [];
        }
        const seen = new Set();
        for (const row of data ?? [])
            seen.add(row.user_id);
        return Array.from(seen);
    }
    async softDeleteMessageRange(userId, days) {
        const cutoff = new Date(Date.now() - days * 86400000).toISOString();
        const { error } = await this.client
            .from('messages')
            .delete()
            .eq('user_id', userId)
            .gte('created_at', cutoff);
        if (error)
            throw error;
    }
    async exportAllData(userId) {
        const [messages, memories, journal, insights, letters] = await Promise.all([
            this.getMessages(userId, 10000),
            this.getMemories(userId),
            this.getJournalEntries(userId),
            this.getInsights(userId),
            this.getWeeklyLetters(userId),
        ]);
        return { messages, memories, journal, insights, weekly_letters: letters };
    }
    async hardDeleteAll(userId) {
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
    async getJournalEntries(userId, month) {
        let query = this.client
            .from('journal_entries')
            .select('*')
            .eq('user_id', userId)
            .order('date', { ascending: false });
        if (month) {
            const startDate = `${month}-01`;
            const [year, mon] = month.split('-').map(Number);
            const endDate = new Date(year, mon, 0).toISOString().split('T')[0];
            query = query.gte('date', startDate).lte('date', endDate);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        return data ?? [];
    }
    async getJournalEntry(userId, date) {
        const { data, error } = await this.client
            .from('journal_entries')
            .select('*')
            .eq('user_id', userId)
            .eq('date', date)
            .single();
        if (error && error.code !== 'PGRST116')
            throw error;
        return data;
    }
    async getConversations(userId, limit = 30) {
        const { data, error } = await this.client
            .from('conversations')
            .select('*')
            .eq('user_id', userId)
            .not('summary', 'is', null)
            .order('date', { ascending: false })
            .limit(limit);
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async upsertConversation(userId, date, summary, title, messageCount) {
        const { data, error } = await this.client
            .from('conversations')
            .upsert({ user_id: userId, date, summary, title, message_count: messageCount }, { onConflict: 'user_id,date' })
            .select()
            .single();
        if (error) {
            if (this.isMissingTable(error))
                return null;
            throw error;
        }
        return data;
    }
    async getLastConversationSummaries(userId, limit = 3) {
        const { data, error } = await this.client
            .from('conversations')
            .select('summary, date, title')
            .eq('user_id', userId)
            .not('summary', 'is', null)
            .order('date', { ascending: false })
            .limit(limit);
        if (error) {
            if (this.isMissingTable(error))
                return [];
            return [];
        }
        return (data ?? []).map((c) => `[${c.date}${c.title ? ` — ${c.title}` : ''}]: ${c.summary}`);
    }
    async upsertPlace(userId, name, emotionalContext) {
        const { data: existing, error: fetchErr } = await this.client
            .from('places')
            .select('id, mention_count, geocoded')
            .eq('user_id', userId)
            .eq('name', name)
            .maybeSingle();
        if (fetchErr && !this.isMissingTable(fetchErr))
            throw fetchErr;
        if (fetchErr && this.isMissingTable(fetchErr))
            return null;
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
            if (error) {
                if (this.isMissingTable(error))
                    return null;
                throw error;
            }
            return data;
        }
        else {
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
            if (error) {
                if (this.isMissingTable(error))
                    return null;
                throw error;
            }
            return data;
        }
    }
    async updatePlaceCoords(placeId, latEncrypted, lngEncrypted) {
        const { error } = await this.client
            .from('places')
            .update({ lat_encrypted: latEncrypted, lng_encrypted: lngEncrypted, geocoded: true })
            .eq('id', placeId);
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async getPlaces(userId) {
        const { data, error } = await this.client
            .from('places')
            .select('id, name, mention_count, glow_intensity, emotional_context, geocoded, lat_encrypted, lng_encrypted, first_mentioned_at, last_mentioned_at')
            .eq('user_id', userId)
            .order('mention_count', { ascending: false });
        if (error) {
            if (this.isMissingTable(error))
                return [];
            throw error;
        }
        return data ?? [];
    }
    async getPlaceContext(placeId) {
        const { data, error } = await this.client
            .from('place_memories')
            .select('context_excerpt, memories:memory_id(id, content, type, created_at), people:person_id(id, name, mention_count)')
            .eq('place_id', placeId);
        if (error) {
            if (this.isMissingTable(error))
                return { memories: [], people: [] };
            throw error;
        }
        const rows = data ?? [];
        const memories = rows
            .filter((r) => r.memories)
            .map((r) => ({ ...r.memories, context_excerpt: r.context_excerpt }));
        const people = rows
            .filter((r) => r.people)
            .map((r) => ({ ...r.people, context_excerpt: r.context_excerpt }));
        const excerpts = rows
            .filter((r) => !r.memories && !r.people && r.context_excerpt)
            .map((r) => ({ id: '', content: r.context_excerpt, created_at: '' }));
        return { memories: [...memories, ...excerpts], people };
    }
    async addPlaceMemory(placeId, memoryId, personId, contextExcerpt) {
        const { error } = await this.client.from('place_memories').insert({
            place_id: placeId,
            memory_id: memoryId ?? null,
            person_id: personId ?? null,
            context_excerpt: contextExcerpt ?? null,
        });
        if (error && !this.isMissingTable(error))
            throw error;
    }
    async updatePlace(userId, placeId, patch) {
        const { data, error } = await this.client
            .from('places')
            .update(patch)
            .eq('id', placeId)
            .eq('user_id', userId)
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
    async upsertJournalEntry(userId, date, summary, mood, keyTopics) {
        const { data, error } = await this.client
            .from('journal_entries')
            .upsert({
            user_id: userId,
            date,
            summary,
            mood,
            key_topics: keyTopics,
        }, { onConflict: 'user_id,date' })
            .select()
            .single();
        if (error)
            throw error;
        return data;
    }
};
exports.SupabaseService = SupabaseService;
exports.SupabaseService = SupabaseService = SupabaseService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], SupabaseService);
//# sourceMappingURL=supabase.service.js.map