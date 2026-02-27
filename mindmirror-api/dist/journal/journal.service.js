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
exports.JournalService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let JournalService = class JournalService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getEntries(userId, month) {
        return this.supabaseService.getJournalEntries(userId, month);
    }
    async getEntry(userId, date) {
        return this.supabaseService.getJournalEntry(userId, date);
    }
    async generateEntry(userId, date, language) {
        const targetDate = date ?? new Date().toISOString().split('T')[0];
        const messages = await this.supabaseService.getMessagesByDate(userId, targetDate);
        if (messages.length === 0) {
            throw new common_1.BadRequestException('No messages found for this date. Have a conversation first.');
        }
        const memories = await this.supabaseService.getMemories(userId);
        const messagesText = messages
            .map((m) => `${m.role}: ${m.content}`)
            .join('\n');
        const memoriesText = memories.length > 0
            ? memories.map((m) => `- ${m.content}`).join('\n')
            : 'No memories yet.';
        const journal = await this.claudeService.generateJournalEntry(messagesText, memoriesText, language);
        return this.supabaseService.upsertJournalEntry(userId, targetDate, journal.summary, journal.mood, journal.key_topics);
    }
};
exports.JournalService = JournalService;
exports.JournalService = JournalService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], JournalService);
//# sourceMappingURL=journal.service.js.map