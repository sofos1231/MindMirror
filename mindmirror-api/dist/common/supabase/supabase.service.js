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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupabaseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const supabase_js_1 = require("@supabase/supabase-js");
let SupabaseService = class SupabaseService {
    configService;
    client;
    constructor(configService) {
        this.configService = configService;
    }
    onModuleInit() {
        this.client = (0, supabase_js_1.createClient)(this.configService.getOrThrow('SUPABASE_URL'), this.configService.getOrThrow('SUPABASE_SERVICE_ROLE_KEY'));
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
    async createMessage(userId, role, content) {
        const { data, error } = await this.client
            .from('messages')
            .insert({ user_id: userId, role, content })
            .select()
            .single();
        if (error)
            throw error;
        return data;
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
exports.SupabaseService = SupabaseService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], SupabaseService);
//# sourceMappingURL=supabase.service.js.map