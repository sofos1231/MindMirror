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
exports.HardQuestionService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let HardQuestionService = class HardQuestionService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getToday(userId) {
        const today = new Date().toISOString().split('T')[0];
        const existing = await this.supabaseService.getHardQuestion(userId, today);
        if (existing) {
            return { question: existing.question, date: today, fresh: false };
        }
        const [messages, shadowTopics] = await Promise.all([
            this.supabaseService.getMessages(userId, 50),
            this.supabaseService.getShadowTopics(userId),
        ]);
        const shadows = shadowTopics.map((t) => ({
            topic: t.topic,
            mention_count: t.mention_count,
        }));
        const { question } = await this.claudeService.generateHardQuestion(messages, shadows);
        if (!question) {
            return { question: "What are you actually afraid of?", date: today, fresh: true };
        }
        await this.supabaseService.upsertHardQuestion(userId, today, question);
        return { question, date: today, fresh: true };
    }
};
exports.HardQuestionService = HardQuestionService;
exports.HardQuestionService = HardQuestionService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], HardQuestionService);
//# sourceMappingURL=hard-question.service.js.map