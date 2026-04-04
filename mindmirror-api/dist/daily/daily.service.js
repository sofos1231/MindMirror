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
exports.DailyService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let DailyService = class DailyService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async generate(userId, date, style = 'plain') {
        const targetDate = date ?? new Date().toISOString().split('T')[0];
        const messages = await this.supabaseService.getMessagesByDate(userId, targetDate);
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.map((m) => `- ${m.content}`).join('\n') || 'None';
        const { sentence } = await this.claudeService.generateDailySentence(messages, memoriesText, style);
        if (!sentence)
            return null;
        return this.supabaseService.upsertDailySentence(userId, targetDate, sentence, style);
    }
    async getForDate(userId, date) {
        return this.supabaseService.getDailySentence(userId, date);
    }
};
exports.DailyService = DailyService;
exports.DailyService = DailyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], DailyService);
//# sourceMappingURL=daily.service.js.map