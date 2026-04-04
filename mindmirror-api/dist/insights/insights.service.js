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
var InsightsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightsService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let InsightsService = InsightsService_1 = class InsightsService {
    supabaseService;
    claudeService;
    logger = new common_1.Logger(InsightsService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async generate(userId) {
        const [messages, memories] = await Promise.all([
            this.supabaseService.getMessages(userId, 50),
            this.supabaseService.getMemories(userId),
        ]);
        const memoriesText = memories.map((m) => `- ${m.content}`).join('\n') || 'None';
        let insights = [];
        try {
            insights = await this.claudeService.generateInsights(messages, memoriesText);
        }
        catch (err) {
            this.logger.warn(`generateInsights Claude error: ${err?.message}`);
            return [];
        }
        const saved = [];
        for (const insight of insights) {
            try {
                const row = await this.supabaseService.createInsight(userId, insight);
                if (row)
                    saved.push(row);
            }
            catch (err) {
                this.logger.warn(`createInsight DB error: ${err?.message} (code: ${err?.code})`);
            }
        }
        return saved;
    }
    async getAll(userId) {
        return this.supabaseService.getInsights(userId);
    }
};
exports.InsightsService = InsightsService;
exports.InsightsService = InsightsService = InsightsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], InsightsService);
//# sourceMappingURL=insights.service.js.map