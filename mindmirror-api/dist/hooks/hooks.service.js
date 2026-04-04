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
exports.HooksService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_js_1 = require("../common/supabase/supabase.service.js");
const claude_service_js_1 = require("../common/claude/claude.service.js");
let HooksService = class HooksService {
    supabaseService;
    claudeService;
    constructor(supabaseService, claudeService) {
        this.supabaseService = supabaseService;
        this.claudeService = claudeService;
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
};
exports.HooksService = HooksService;
exports.HooksService = HooksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_js_1.SupabaseService,
        claude_service_js_1.ClaudeService])
], HooksService);
//# sourceMappingURL=hooks.service.js.map