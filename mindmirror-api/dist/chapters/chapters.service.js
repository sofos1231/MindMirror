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
var ChaptersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChaptersService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let ChaptersService = ChaptersService_1 = class ChaptersService {
    supabaseService;
    claudeService;
    logger = new common_1.Logger(ChaptersService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getAll(userId) {
        return this.supabaseService.getChapters(userId);
    }
    async generate(userId) {
        const [messages, memories, journalEntries] = await Promise.all([
            this.supabaseService.getMessages(userId, 100),
            this.supabaseService.getMemories(userId),
            this.supabaseService.getJournalEntries(userId),
        ]);
        const memoriesText = memories
            .slice(0, 20)
            .map((m) => m.content)
            .join('\n');
        const journalSummaries = journalEntries
            .slice(0, 30)
            .map((j) => j.summary);
        const chapters = await this.claudeService.generateChapters(messages, memoriesText, journalSummaries);
        if (chapters.length === 0)
            return [];
        const result = await this.supabaseService.replaceChapters(userId, chapters);
        this.supabaseService.addAuditEvent(userId, 'chapter_created', `${chapters.length} chapter${chapters.length !== 1 ? 's' : ''} identified`).catch(() => { });
        return result;
    }
    async getAudit(userId) {
        return this.supabaseService.getAuditHistory(userId);
    }
    async rebuildAllChapters() {
        this.logger.log('Monthly cron: rebuilding chapters for active users');
        const users = await this.supabaseService.getActiveUsersThisWeek().catch(() => []);
        for (const user of users) {
            try {
                await this.generate(user.id);
                this.logger.log(`Chapters rebuilt for user ${user.id}`);
            }
            catch (err) {
                this.logger.warn(`Chapters rebuild failed for user ${user.id}: ${err?.message}`);
            }
        }
    }
};
exports.ChaptersService = ChaptersService;
__decorate([
    (0, schedule_1.Cron)('0 10 1 * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ChaptersService.prototype, "rebuildAllChapters", null);
exports.ChaptersService = ChaptersService = ChaptersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], ChaptersService);
//# sourceMappingURL=chapters.service.js.map