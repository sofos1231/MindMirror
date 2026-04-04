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
exports.CapsuleService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let CapsuleService = class CapsuleService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async generate(userId, deliveryDate, dnaSections) {
        const messages = await this.supabaseService.getMessages(userId, 50);
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories saved yet.';
        const { letter } = await this.claudeService.generateTimeCapsuleLetter(messages, memoriesText, dnaSections);
        const { data, error } = await this.supabaseService.client
            .from('time_capsules')
            .insert({ user_id: userId, delivery_date: deliveryDate })
            .select('id, delivery_date, created_at')
            .single();
        if (error)
            throw error;
        return {
            id: data.id,
            letter,
            deliveryDate: data.delivery_date,
            generatedAt: data.created_at,
        };
    }
    async getAll(userId) {
        const { data, error } = await this.supabaseService.client
            .from('time_capsules')
            .select('id, delivery_date, created_at')
            .eq('user_id', userId)
            .order('delivery_date', { ascending: true });
        if (error) {
            if (error.code === 'PGRST205')
                return [];
            throw error;
        }
        return data ?? [];
    }
};
exports.CapsuleService = CapsuleService;
exports.CapsuleService = CapsuleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], CapsuleService);
//# sourceMappingURL=capsule.service.js.map