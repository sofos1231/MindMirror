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
var HooksService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HooksService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
const supabase_js_1 = require("@supabase/supabase-js");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let HooksService = HooksService_1 = class HooksService {
    configService;
    supabaseService;
    claudeService;
    logger = new common_1.Logger(HooksService_1.name);
    db;
    constructor(configService, supabaseService, claudeService) {
        this.configService = configService;
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
    }
    onModuleInit() {
        this.db = (0, supabase_js_1.createClient)(this.configService.getOrThrow('SUPABASE_URL'), this.configService.getOrThrow('SUPABASE_SERVICE_ROLE_KEY'));
    }
    async generate(userId) {
        const recentMessages = await this.supabaseService.getMessages(userId, 10);
        const { topic } = await this.claudeService.generateReturnHook(recentMessages);
        if (!topic)
            return null;
        return this.supabaseService.createReturnHook(userId, topic);
    }
    async getLatest(userId) {
        return this.supabaseService.getLatestReturnHook(userId);
    }
    async dismiss(userId, id) {
        await this.supabaseService.dismissReturnHook(userId, id);
        return { success: true };
    }
    async generateHooksForInactiveUsers() {
        this.logger.log('Cron: generating return hooks for inactive users');
        const inactiveIds = await this.getInactiveUserIds().catch((err) => {
            this.logger.warn(`Cron: getInactiveUserIds failed: ${err?.message}`);
            return [];
        });
        let generated = 0;
        let skipped = 0;
        for (const userId of inactiveIds) {
            try {
                const existing = await this.supabaseService.getLatestReturnHook(userId);
                if (existing) {
                    skipped++;
                    continue;
                }
                await this.generate(userId);
                generated++;
            }
            catch (err) {
                this.logger.warn(`Cron: hook generation failed for user ${userId}: ${err?.message}`);
            }
        }
        this.logger.log(`Cron complete: ${generated} generated, ${skipped} skipped (pending hook)`);
    }
    async getInactiveUserIds() {
        const fortyEightHoursAgo = new Date(Date.now() - 48 * 3_600_000).toISOString();
        const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
        const { data: weekData, error: weekError } = await this.db
            .from('messages')
            .select('user_id')
            .eq('role', 'user')
            .gte('created_at', sevenDaysAgo);
        if (weekError)
            throw new Error(`weekData query failed: ${weekError.message}`);
        const weekSet = new Set((weekData ?? []).map((r) => r.user_id));
        const { data: activeData, error: activeError } = await this.db
            .from('messages')
            .select('user_id')
            .eq('role', 'user')
            .gte('created_at', fortyEightHoursAgo);
        if (activeError)
            throw new Error(`activeData query failed: ${activeError.message}`);
        const activeSet = new Set((activeData ?? []).map((r) => r.user_id));
        return [...weekSet].filter((id) => !activeSet.has(id));
    }
};
exports.HooksService = HooksService;
__decorate([
    (0, schedule_1.Cron)('0 */6 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HooksService.prototype, "generateHooksForInactiveUsers", null);
exports.HooksService = HooksService = HooksService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], HooksService);
//# sourceMappingURL=hooks.service.js.map