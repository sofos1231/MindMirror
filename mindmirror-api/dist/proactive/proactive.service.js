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
exports.ProactiveService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let ProactiveService = class ProactiveService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getSmartQuestion(userId) {
        const allMessages = await this.supabaseService.getMessages(userId, 100);
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const recentMessages = allMessages.filter((m) => new Date(m.created_at) >= sevenDaysAgo);
        const lastMsg = allMessages[allMessages.length - 1];
        const daysSinceLastConversation = lastMsg
            ? Math.floor((Date.now() - new Date(lastMsg.created_at).getTime()) / (1000 * 60 * 60 * 24))
            : 99;
        const memories = await this.supabaseService.getMemories(userId);
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories yet.';
        const shadow = await this.supabaseService.getEligibleShadowTopic(userId).catch(() => null);
        if (shadow) {
            await this.supabaseService.recordShadowSurfaced(shadow.id).catch(() => { });
            const count = shadow.mention_count;
            const question = await this.claudeService
                .generateSmartDailyQuestion(recentMessages.map((m) => ({ role: m.role, content: m.content })), memoriesText, daysSinceLastConversation, shadow.topic, count)
                .catch(() => null);
            if (question)
                return question;
        }
        return this.claudeService.generateSmartDailyQuestion(recentMessages.map((m) => ({ role: m.role, content: m.content })), memoriesText, daysSinceLastConversation);
    }
};
exports.ProactiveService = ProactiveService;
exports.ProactiveService = ProactiveService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], ProactiveService);
//# sourceMappingURL=proactive.service.js.map