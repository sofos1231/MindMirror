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
var PortraitService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortraitService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
function getWeekStart() {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    return monday.toISOString().split('T')[0];
}
let PortraitService = PortraitService_1 = class PortraitService {
    supabaseService;
    claudeService;
    logger = new common_1.Logger(PortraitService_1.name);
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    async getLatest(userId) {
        return this.supabaseService.getLatestPortrait(userId);
    }
    async getAll(userId) {
        return this.supabaseService.getAllPortraits(userId);
    }
    async generate(userId) {
        const weekStart = getWeekStart();
        const existing = await this.supabaseService.getLatestPortrait(userId);
        if (existing?.week_start === weekStart && existing?.portrait)
            return existing;
        return this.generateAndSave(userId, weekStart);
    }
    async generateAndSave(userId, weekStart) {
        const [recentMessages, memories] = await Promise.all([
            this.supabaseService.getMessages(userId, 50),
            this.supabaseService.getMemories(userId),
        ]);
        const memoriesText = memories
            .slice(0, 20)
            .map((m) => m.content)
            .join('\n');
        const { portrait } = await this.claudeService.generatePortrait(recentMessages, memoriesText);
        if (!portrait)
            return null;
        const result = await this.supabaseService.upsertPortrait(userId, weekStart, portrait);
        this.supabaseService
            .addAuditEvent(userId, 'portrait_generated', 'Weekly portrait rebuilt')
            .catch(() => { });
        return result;
    }
    async rebuildAllPortraits() {
        this.logger.log('Sunday cron: rebuilding portraits for active users');
        const weekStart = getWeekStart();
        const users = await this.supabaseService.getActiveUsersThisWeek().catch(() => []);
        for (const user of users) {
            try {
                await this.generateAndSave(user.id, weekStart);
                this.logger.log(`Portrait rebuilt for user ${user.id}`);
            }
            catch (err) {
                this.logger.warn(`Portrait rebuild failed for user ${user.id}: ${err?.message}`);
            }
        }
    }
};
exports.PortraitService = PortraitService;
__decorate([
    (0, schedule_1.Cron)('0 20 * * 0'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PortraitService.prototype, "rebuildAllPortraits", null);
exports.PortraitService = PortraitService = PortraitService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], PortraitService);
//# sourceMappingURL=portrait.service.js.map